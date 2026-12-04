import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { compileModule } from "./compile-module.ts";
import * as domain from "../lib/domain.ts";
import type { Editor } from "../lib/domain.ts";
const require = createRequire(import.meta.url);
const { NextRequest, NextResponse } = require("next/server");
class AppError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
class Redirect extends Error {
  path: string;
  constructor(path: string) {
    super("Redirect: " + path);
    this.path = path;
  }
}
const navigation = {
  redirect: (path: string) => {
    throw new Redirect(path);
  },
  notFound: () => {
    throw new Redirect("/404");
  },
};
const person = (
  sites: domain.EditorialSite[],
  role: "admin" | "editor" = "editor",
): Editor => ({
  id: "own-id",
  email: "own@test.invalid",
  name: "Test",
  role,
  sites,
  domains: ["person", "source", "place"],
  can_publish: true,
  can_publish_folkedans: true,
  active: true,
});
function fixture(initial = person(["folkedans"])) {
  let user: Editor | null = initial,
    sessionEmail: string | undefined = initial.email,
    verified = true,
    delegated = 0;
  const provider = {
    getSession: async () => ({
      data: sessionEmail
        ? {
            user: {
              id: "auth-user",
              email: sessionEmail,
              emailVerified: verified,
            },
          }
        : null,
    }),
    handler: () => ({
      POST: async () => {
        delegated++;
        return NextResponse.json({ ok: true });
      },
      GET: async () => NextResponse.json({ ok: true }),
    }),
  };
  const store = {
    editorFor: async (email: string) =>
      user?.active && user.email === email.toLowerCase() ? user : null,
    AppError,
  };
  const auth = compileModule(new URL("../lib/auth.ts", import.meta.url), {
    "server-only": {},
    "@neon/auth/next/server": { createNeonAuth: () => provider },
    "next/navigation": navigation,
    "./db": { configured: () => true },
    "./domain": domain,
    "./store": store,
  });
  return {
    auth,
    provider,
    store,
    setUser: (next: Editor | null) => {
      user = next;
      sessionEmail = next?.email;
      verified = true;
    },
    setSession: (email: string | undefined, isVerified = true) => {
      sessionEmail = email;
      verified = isVerified;
    },
    calls: () => delegated,
  };
}

test("Tilgangssjekken nektar feil redaksjon, deaktivert konto og ustadfesta innlogging", async () => {
  const f = fixture();
  assert.equal((await f.auth.requireEditor("folkedans")).id, "own-id");
  await assert.rejects(
    () => f.auth.requireEditor("balladearkivet"),
    (e: any) => e.path === "/ingen-tilgang",
  );
  f.setUser(person(["balladearkivet"]));
  await assert.rejects(
    () => f.auth.requireEditor("folkedans"),
    (e: any) => e.path === "/ingen-tilgang",
  );
  f.setUser(person(["folkedans", "balladearkivet"]));
  await f.auth.requireEditor("folkedans");
  await f.auth.requireEditor("balladearkivet");
  f.setSession("own@test.invalid", false);
  assert.equal(await f.auth.currentEditor(), null);
  f.setUser({ ...person(["folkedans"]), active: false });
  await assert.rejects(
    () => f.auth.requireEditor(),
    (e: any) => e.path === "/logg-inn",
  );
});

test("Direkte sider og serverhandlingar les eller endrar aldri den andre redaksjonen", async () => {
  const archives = [
    "framlegg/page",
    "framlegg/[id]/page",
    "register/page",
    "register/[id]/page",
    "register/ny/page",
    "register/sla-saman/page",
    "publisering/page",
    "historikk/page",
    "lydopptak/page",
  ];
  for (const [site, files] of [
    ["balladearkivet", archives],
    [
      "folkedans",
      [
        "melodiar/page",
        "melodiar/[id]/page",
        "folkedans/framlegg/page",
        "folkedans/historikk/page",
        "folkedans/standardprompt/page",
        "folkedans/lister/page",
        "folkedans/lister/[id]/page",
        "folkedans/lister/ny/page",
        "melodiar/ny/page",
      ],
    ],
  ] as const) {
    const other = site === "folkedans" ? "balladearkivet" : "folkedans",
      f = fixture(person([other]));
    let reads = 0;
    const privateData = new Proxy(
      { AppError },
      {
        get: (_t, key) =>
          key === "AppError"
            ? AppError
            : () => {
                reads++;
                throw Error("Private data was accessed");
              },
      },
    );
    const deps: any = {
      "@/lib/auth": f.auth,
      "@/lib/domain": domain,
      "next/navigation": navigation,
      "@/app/components": {},
      "@/app/actions": {},
      "@/app/melody-actions": {},
      "@/lib/musicxml-prompt": {},
      "@/lib/dances": {},
      "@/lib/dance-input": {},
      "@/lib/db": {},
      "@/app/dance-actions": {},
      "../dance-form": {},
      "./prompt": {},
      "./list-proposals": {},
      "./dance-sheet": {},
    };
    for (const lib of ["store", "publication", "audio", "melodies"])
      deps["@/lib/" + lib] = privateData;
    for (const file of files) {
      const page = compileModule(
        new URL("../app/(panel)/" + file + ".tsx", import.meta.url),
        new Proxy(deps, {
          get: (target, key: string) => (key in target ? target[key] : {}),
          getOwnPropertyDescriptor: () => ({
            enumerable: true,
            configurable: true,
          }),
        }),
      );
      await assert.rejects(
        () =>
          page.default({
            params: Promise.resolve({ id: "private" }),
            searchParams: Promise.resolve({}),
          }),
        (e: any) => e.path === "/ingen-tilgang",
        file,
      );
      assert.equal(reads, 0, file + " must deny access before fetching data");
    }
  }
  for (const [file, site, names] of [
    [
      "actions.ts",
      "balladearkivet",
      [
        "reviewRecordFeedback",
        "decide",
        "takeIntoRegister",
        "undoDecision",
        "toggleAudio",
        "updateRecording",
      ],
    ],
    [
      "melody-actions.ts",
      "folkedans",
      [
        "uploadMusicXml",
        "approveMusicXml",
        "saveMelodyTempo",
        "decideMelodyFeedback",
      ],
    ],
  ] as const) {
    const f = fixture(
      person([site === "folkedans" ? "balladearkivet" : "folkedans"]),
    );
    let writes = 0;
    const data = new Proxy(
      { AppError },
      {
        get: (_t, key) =>
          key === "AppError"
            ? AppError
            : () => {
                writes++;
                throw Error("Mutation attempted");
              },
      },
    );
    const actions = compileModule(new URL("../app/" + file, import.meta.url), {
      "@/lib/auth": f.auth,
      "@/lib/store": data,
      "@/lib/melodies": data,
      "@/lib/melody-create": data,
      "@/lib/domain": domain,
      "next/navigation": navigation,
      "next/cache": {},
      "next/headers": {},
    });
    for (const name of names)
      await assert.rejects(
        () => actions[name](new FormData()),
        (e: any) => e.path === "/ingen-tilgang",
        name,
      );
    assert.equal(writes, 0);
  }
});

test("Menyen viser berre tildelte redaksjonar, medan profilen er felles", async () => {
  for (const sites of [
    ["folkedans"],
    ["balladearkivet"],
    ["folkedans", "balladearkivet"],
  ] as domain.EditorialSite[][]) {
    const f = fixture(person(sites));
    const layout = compileModule(
      new URL("../app/(panel)/layout.tsx", import.meta.url),
      { "@/lib/auth": f.auth, "@/lib/domain": domain },
    );
    const html = renderToStaticMarkup(await layout.default({ children: null }));
    assert.equal(
      html.includes('href="/melodiar"'),
      sites.includes("folkedans"),
    );
    assert.equal(
      html.includes('href="/framlegg"'),
      sites.includes("balladearkivet"),
    );
    assert(html.includes('href="/profil"'));
    assert(!html.includes('href="/redaktorar"'));
  }
});

test("Profilhandlinga bruker innlogga redaktør-ID og tek ikkje imot rettsendringar", async () => {
  const f = fixture();
  let saved: unknown[] = [];
  const actions = compileModule(
    new URL("../app/profile-actions.ts", import.meta.url),
    {
      "@/lib/auth": f.auth,
      "@/lib/profile": {
        saveOwnName: async (...args: unknown[]) => {
          saved = args;
        },
      },
      "@/lib/store": { AppError },
      "next/cache": { revalidatePath: () => {} },
      "next/navigation": navigation,
    },
  );
  const data = new FormData();
  data.set("name", "Nytt namn");
  data.set("id", "another-editor");
  data.set("sites", "balladearkivet");
  data.set("role", "admin");
  await assert.rejects(
    () => actions.changeOwnName(data),
    (e: any) => e.path === "/profil?lagra=1",
  );
  assert.deepEqual(saved, ["own-id", "Nytt namn"]);
});

test("Innloggingsproxyen opnar berre ei ny adresse for eit bunde e-postbyte", async () => {
  const f = fixture(),
    token = "x".repeat(43);
  const http = compileModule(
    new URL("../lib/profile-http.ts", import.meta.url),
    { "./store": { AppError } },
  );
  const route = compileModule(
    new URL("../app/api/auth/[...path]/route.ts", import.meta.url),
    {
      "@/lib/auth": f.auth,
      "@/lib/store": f.store,
      "@/lib/profile-http": http,
      "@/lib/profile": {
        emailChangeCookie: "editor-email-change",
        mayUseEmailChange: async (t: string, email: string, old: string) =>
          t === token &&
          email === "new@test.invalid" &&
          old === "own@test.invalid",
      },
    },
  );
  const request = (
    path: string,
    body: any,
    origin = "https://panel.test",
    cookie = "",
  ) =>
    new NextRequest("https://panel.test/api/auth/" + path, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin,
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify(body),
    });
  const call = (path: string, body: any, origin?: string, cookie?: string) =>
    route.POST(request(path, body, origin, cookie), {
      params: Promise.resolve({ path: path.split("/") }),
    });
  assert.equal(
    (
      await call("email-otp/send-verification-otp", {
        email: "new@test.invalid",
        type: "sign-in",
      })
    ).status,
    200,
  );
  assert.equal(f.calls(), 0);
  assert.equal(
    (
      await call("sign-in/email-otp", {
        email: "new@test.invalid",
        otp: "123456",
      })
    ).status,
    401,
  );
  assert.equal(f.calls(), 0);
  assert.equal(
    (await call("sign-up/email", { email: "new@test.invalid" })).status,
    404,
  );
  assert.equal((await call("sign-in/email-otp", null)).status, 400);
  assert.equal(
    (await call("sign-in/email-otp", { email: "x".repeat(5000) })).status,
    413,
  );
  assert.equal(
    (
      await call("email-otp/send-verification-otp", {
        email: "new@test.invalid",
        type: "email-verification",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call(
        "email-otp/send-verification-otp",
        { email: "own@test.invalid", type: "sign-in" },
        "https://evil.test",
      )
    ).status,
    403,
  );
  assert.equal(f.calls(), 0);
  const cookie = "editor-email-change=" + token;
  assert.equal(
    (
      await call(
        "email-otp/send-verification-otp",
        { email: "new@test.invalid", type: "sign-in" },
        undefined,
        cookie,
      )
    ).status,
    200,
  );
  assert.equal(f.calls(), 1);
  assert.equal(
    (
      await call(
        "sign-in/email-otp",
        { email: "new@test.invalid", otp: "123456" },
        undefined,
        cookie,
      )
    ).status,
    200,
  );
  assert.equal(f.calls(), 2);
  f.setSession("another@test.invalid");
  assert.equal(
    (
      await call(
        "sign-in/email-otp",
        { email: "new@test.invalid", otp: "123456" },
        undefined,
        cookie,
      )
    ).status,
    401,
  );
  assert.equal(f.calls(), 2);
});

test("Profil-API krev rett opphav, skjuler token og fullfører berre etter stadfesta ny adresse", async () => {
  const f = fixture(),
    token = "x".repeat(43);
  let started: unknown[] = [];
  let completed: unknown[] = [];
  const http = compileModule(
    new URL("../lib/profile-http.ts", import.meta.url),
    { "./store": { AppError } },
  );
  const profile = {
    emailChangeCookie: "editor-email-change",
    emailChangeSeconds: 900,
    beginEmailChange: async (...args: unknown[]) => {
      started = args;
      return { token, email: "new@test.invalid" };
    },
    completeEmailChange: async (...args: unknown[]) => {
      if (!args[2]) throw new AppError("Stadfest adressa.", 403);
      completed = args;
    },
  };
  const deps = {
    "@/lib/auth": f.auth,
    "@/lib/profile": profile,
    "@/lib/store": { AppError },
    "@/lib/profile-http": http,
  };
  const start = compileModule(
    new URL("../app/api/profile/email/start/route.ts", import.meta.url),
    deps,
  );
  const req = (
    url: string,
    body?: any,
    origin = "https://panel.test",
    cookie = "",
  ) =>
    new NextRequest("https://panel.test" + url, {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        ...(cookie ? { cookie } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  assert.equal(
    (
      await start.POST(
        req(
          "/api/profile/email/start",
          { email: "new@test.invalid" },
          "https://evil.test",
        ),
      )
    ).status,
    403,
  );
  assert.deepEqual(started, []);
  for (const body of [null, [], { email: "x".repeat(5000) }])
    assert(
      [400, 413].includes(
        (await start.POST(req("/api/profile/email/start", body))).status,
      ),
    );
  const response = await start.POST(
    req("/api/profile/email/start", {
      email: "new@test.invalid",
      editor_id: "another-id",
      role: "admin",
    }),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(started, ["own-id", "own@test.invalid", "new@test.invalid"]);
  assert.deepEqual(await response.json(), { email: "new@test.invalid" });
  assert(response.headers.get("set-cookie")?.includes("HttpOnly"));
  const complete = compileModule(
    new URL("../app/api/profile/email/complete/route.ts", import.meta.url),
    deps,
  );
  f.setSession("new@test.invalid", false);
  assert.equal(
    (
      await complete.POST(
        req(
          "/api/profile/email/complete",
          undefined,
          undefined,
          "editor-email-change=" + token,
        ),
      )
    ).status,
    403,
  );
  f.setSession("new@test.invalid", true);
  const done = await complete.POST(
    req(
      "/api/profile/email/complete",
      undefined,
      undefined,
      "editor-email-change=" + token,
    ),
  );
  assert.equal(done.status, 200);
  assert.deepEqual(completed, [token, "new@test.invalid", true]);
  assert(done.headers.get("set-cookie")?.includes("Max-Age=0"));
});
