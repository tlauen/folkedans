"use client";
import { createAuthClient } from "@neon/auth/next";
export default function Logout() {
  return (
    <main className="omslag public-content">
      <h1>Logg ut</h1>
      <button
        onClick={async () => {
          await createAuthClient().signOut();
          window.location.assign("/logg-inn");
        }}
      >
        Logg ut av redaksjonen
      </button>
    </main>
  );
}
