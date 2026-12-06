"""Manuelt avlesne stavingar og rytmar frå dei registrerte skanderingssidene.

q = vassrett strek, e = loddrett strek, s = punkt. Fleire kodar skilde med
komma er teikn side om side (fleire tonar); dq/h/dh er stabla teikn (éin tone).
'=' hentar det felles omkvedet frå den kontrollerte førsteversmelodien.
"""
songs=[]

def song(id,boundaries,chorus_lines=()):
    item=dict(id=id,track_id=id,boundaries=boundaries,chorus_lines=list(chorus_lines),verses=[])
    songs.append(item)
    return item

def verse(item,number,page,*lines,**extra):
    item['verses'].append(dict(number=number,page=page,lines=list(lines),**extra))

s=song('liten-lavrans',[0,8,16.5,24.5,32.5,44],[4])
verse(s,1,109)
verse(s,2,109,
'~:e Inn:q så:q kje-:q me:e ho:e Si-:q ga-:q ró,:dq',
'dæ:e gull:q av:q hæ-:q na:q glor::q,dh',
'du:e,e va’:e så:e vent:q eitt:q skjuk-:e,e mor-:q sve-:q ni,:q',
'va’:q du:e ’kji:e svi-:q ka:e,e blo.:h,h','=')
verse(s,3,109,
'Ho:e tek:q ’en:q li-:q ten:e,e Lav-:q rans-:q son-:q en,:e',
'å:e legg:q ’en:e i:e sva-:q na:q dón,:q,h',
'så:q ka-:e,e sta:e ho:e på:q ’en:q fò-:e,e la-:q ha-:q men,:q',
'u-:q ti:e sitt:e fæ-:q ers:e,e tón.:h,h','=')
verse(s,4,109,
'Ho:e tek:q ’en:q li-:q ten:e,e Lav-:q rans-:q son-:q en:e',
'å:e legg:q ’en:e i:e sva-:q na:q kis-:q te,:h',
'så:q ka-:e,e sta:e ho:e på:q ’en:q fò-:e,e la-:q ha-:q men,:e',
'så:e in-:q gjen:e u-:e tav:q dæ:e,e vis-:h te.:h','=')
verse(s,5,109,
'~:e Kun-:e gen:e vil-:e le:e ut:q å:e,e vei-:q e:q hind:dq',
'ut:e i:q den:q mor-:q go:q stund,:q,h',
'så:q fann:e,e han:q på:q den:q fljó-:e,e te:q fò-:q li,:e',
'som:e løy-:q pe:e så:e laus:q i:e,e lund.:h,h','=')
verse(s,6,109,
'~:e Kun-:q gen:e let:e gje-:q ra:e,e mann-:q gar-:q den,:dq',
'han:e fljó-:q tan:q fò-:q len:e vill’:e fan-:q ge;:h',
'han:q gjò-:e,e re’n:q spak:q på:q lis-:e,e lom:q bi-:q li,:e',
'han:e et-:q te:e,e kun-:q gen:e vill’:e gan-:h ge.:h','=')
verse(s,7,109,
'«De:e se-:q kje:e den:e fò-:q len:e på:e sta-:q,q den:dq',
'å:e gje-:q va:e han:e høy:q å:q korn,:q,h',
'alt:q mæ:e,e eg:q gjen-:q ge:e i:e øl-:e,e sto-:q ga:q',
'å:q drik-:q ke:e av:e syl-:q var:e,e horn!:h,h','=')
verse(s,8,109,
'De:e se-:q kje:e den:e fò-:q len:e på:e sta-:q,q den:dq',
'å:e gje-:q ve:e han:e høy:q å:q håm,:q,h',
'alt:q mæ:e,e eg:q gjen-:q ge:e i:e øl-:e,e sto-:q ga:q',
'å:q drik-:q ke:e av:e syl-:q var:e,e skål!»:h,h','=')
verse(s,9,110,
'~:e «Høy-:q rer:e du:e dæ,:q du:e,e li-:q ten:e små-:e dreng-:q jen::e',
'du:e gje-:q re:e dæ:e av:q di:q æ-:q re::h',
'du:q gje-:e,e ve:e meg:e vatn:e,e ó:q ev-:e,e re:q brun-:q nen,:q',
'som:q dæ:e,e ren-:q ne:e dæ:e skjæ-:h re!»:h','=')
verse(s,10,110,
'~:e Inn:q kjem:q li-:q ten:e,e små-:q dreng-:q jen,:dq ~:e',
'sei-:q e:e han:e der:q i:q frå::q,dh',
'«Fò-:e,e len,:q upp-:q på:q sta-:e,e den:q sten-:q de,:e',
'han:e ta-:q lar:e dæ:e man-:q ne:e,e mål.:h,h','=')
verse(s,11,110,
'~:e Fò-:q len,:q upp-:q på:e,e sta-:q den:q sten-:q de,:e',
'så:e syr-:q gje-:e leg:e mon-:q ne:e han:e rø-:q e;:h',
'eg:q ti-:e,e kje,:e dæ:e læt:q i:q ho-:e,e noms:q haus-:q en,:e',
'som:e li-:q ten:e,e Lav-:q rans:e dæ:e vø-:h re.»:h','=')
verse(s,12,110,
'~:e Kun-:q gen:q gjekk:q at:e,e stall-:q hu-:q se,:q',
'vil-:e le:e ly-:q e:e på:e fò-:q la:q mål;:q,h',
'dæ:q va’:e,e ’kji:q an-:q ten:q ev:e,e hell:q stev,:q',
'at:q fò-:q len:e han:e ta-:q la:e,e då.:h,h','=')
verse(s,13,110,
'~:e «Eg:q sko’:q skruv:q i:e,e skar-:q la-:q kji:dq ~:e',
'un-:q de:e din:e sa-:q len:q skje-:q ra,:dh',
'vi’:e,e du:q fru-:q va:q Si-:e,e ga-:q ró:q',
'i:q mor-:q go:e ti:e kyr-:q kja:e,e be-:h ra.»:h','=')
verse(s,14,110,
'«Du:e tar:q in-:e kji:e skruv:q i:e,e skar-:q la-:q kji:dq ~:e',
'un-:q de:e min:e sa-:q len:q sni-:q e;:dh',
'al-:e li:e sko’:q fru-:q va:q Si-:e,e ga-:q ró:q',
'på:q meg:q ti:e,e kyr-:q kja:e,e ri-:h e.:h','=')
verse(s,15,110,
'~:e In-:e kji:e vi’:e eg:e fru-:q va:e,e Si-:q ga-:q ró:dq',
'i:e mor-:q go:e ti:e kyr-:q kja:q be-:q ra,:h',
'men:q eg:e,e be-:e re:e hel-:q le:q få’:e,e i:q min,:q,q',
'sko’:q dæ:e no:e no-:q ko:e,e ve-:h ra.»:h','=')
verse(s,16,110,
'~:e Inn:q så:q kje-:q me:e,e dan-:q ske:q kun-:dq gen,:e',
'dæ:q rann:q tå-:e rir:e på:q kinn::q,dh',
'«Tvy:e,e så:q vor-:e re:e deg:q Si-:e,e ga-:q ró,:q',
'for:q skap-:q te:e du:e son-:q en:e,e min!»:h,h','=')
verse(s,17,110,
'«Så:e sårt:q mon-:e ne:e eg:q dæ:e,e tre-:q,q ga,:dq',
'så:e sårt:q mon-:e ne:e eg:q dæ:q ang-:q re;:h',
'eg:e sko’:e ta-:e,e ka:q av:q ’en:q fò-:e,e la-:q ha-:q men:e',
'å:e sjov:q i-:e kring:e lon-:q di:e,e gan-:h ge.:h','=')
verse(s,18,110,
'~:e Høyr:q du:q dæ:q du:e,e dan-:q ske:q kun-:dq gen,:e',
'hott:q eg:q ta-:q lar:e ti:e deg::q,h',
'du:q læ-:e,e te:e den:e yng-:q ste:q dót-:e,e te:q di:q,q',
'van-:e dre:e i-:e kring:e lon-:q di:e mæ:e meg!»:h,h','=')
verse(s,19,110,
'Dæ:e va’:q no:e den:e dan-:q ske:e,e kun-:q,q gen,:dq',
'han:e slo:q si:q hånd:q i:q bór::q,dh',
'«Hòs-:e,e te:q styg-:e ge:e æ’:e du:e Si-:e,e ga-:q ró:q',
'ti:q van-:e dre:e i-:e kring:e lon-:q di:e,e sjøv.»:h,h','=')
verse(s,20,110,
'Ho:e slo:q ti:q dei:q mæ:e,e tus-:q se-:q grei-:dq pen:e',
'u-:q ti:e den:e sa-:q ma:q stund;:q,h',
'ho:q skap-:e,e te:e dei:e i:q tri:q vid-:e,e de:q bjøn-:q nir:e',
'ti:e lau-:q pe:e der:e laus:q i:e,e lund.:h,h','=')
verse(s,21,110,
'Ho:e skap-:q te:e dei:e i:q tri:e,e vid-:q de:q bjøn-:q nir:e',
'i:e grø-:q nan:q lun-:q den:e at:e gan-:q ge,:h',
'ti:e dei:e te-:e,e ke:q bå-:q ni:e ó:e mó-:e,e er-:q smag-:q gji:e',
'å:e før:q dæ:e,e upp:q ti:e,e man-:h ni.:h','=')

s=song('mass-og-lasse',[0,4,8,12,14,16,20],[1,5])
verse(s,1,187)
verse(s,2,188,
'Og:e Mass:e spen-:s de:s bo-:e gjin:s,s opp:e fyr:s sitt:s kne,:e','=',
'så:e skaut’n:e,e bjøð-:e nen:s så:s han:e datt:s,s ned.:e',
'«E:s trur’n:s datt,»:e sa:s ’n:s Mass.:e',
'«Kom:s tak’n:s fatt,»:e sa:s ’n:s Lass.:e','=')
verse(s,3,188,
'Han:e Mass:e drog:s,s bjøðn’:e,s te:s Hos-:e lø-:s se:s by,:e','=',
'der:e sto:e ai:e bik-:e kje:s og:s ga-:e pa:s i:s sky.:e',
'«Vil:s ho:s bi-:s te?»:s sa:s ’n:s Mass.:e',
'«D’æ:s ’kje:s sæt:s på!»:s sa:s ’n:s Lass.:e','=')
verse(s,4,188,
'Og:e Mass:e slo:s,s klo’-:e ne:s i:s bik-:e kje-:s,s skinn,:e','=',
'og:e reng-:e de:s det:s ut:e så:s,s fyrr:e va:s,s inn.:e',
'«Æ:s ho:s dau?»:e sa:s ’n:s Mass.:e',
'«Så:s ai:s sild»,:e sa:s ’n:s Lass.:e','=')
verse(s,5,188,
'Han:e Mass:e slæp-:s te:s bjøð-:e nen:s te:s Hos-:e lø-:s se:s hus,:e','=',
'og:e der:e va:s no:s myk-:e jy:s,s le-:e ven:s og:s sus.:e',
'«Drik-:s ke:s me!»:e sa:s ’n:s Mass.:e',
'«Te:s me:s stur-:s te!»:s sa:s ’n:s Lass.:e','=')
verse(s,6,188,
'~:e Mass:e sleng-:s de:s bjøð-:e nen:s på:s stu-:e gu-:s,s golv,:e','=',
'så:e alt:e kvend-:e fol-:e kjet:s i:s stu-:e gunn:s,s skolv.:s',
'«Dai:s ver-:s te:s ræd-:s de?»:s sa:s ’n:s Mass.:e',
'«Lat:s så:s bli!»:e sa:s ’n:s Lass.:e','=')
verse(s,7,188,
'~:e Lass:e han:s,s ko-:e ka:s ain:s rjo-:e me-:s,s graut,:e','=',
'så:e fem-:e ten:e kjer-:s in-:s ga:s i:s smør-:e et:s,s flaut.:e',
'«Han:s æ:s hait,»:e sa:s ’n:s Mass.:e',
'«Han:s æ:s fait,»:e sa:s ’n:s Lass.:e','=')
verse(s,8,189,
'Han:e Mass:e set-:s te:s øl-:e tun-:s na:s opp-:e på:s,s bord,:e','=',
'så:e slo:e ’n:s i:s hal-:e sen:s kor:s ai-:e nas-:s te:s tår.:s',
'«Tvi:s koss:s du:s drakk!»:e så:s ’n:s Lass.:e',
'«Eg:s va:s tysst,»:e sa:s ’n:s Mass.:e','=')
verse(s,9,189,
'~:e Då:e vart:s ’n:s Las-:e se:s så:s rai:e så:s ain:s tysk,:e','=',
'han:e sput-:e ta:s og:s ban-:e na:s så:s han:e vo-:s re:s rysk::e',
'«Du:s ska:s blø!»:e sa:s ’n:s Lass.:e',
'«Lat:s uss:s slåst!»:e sa:s ’n:s Mass.:e','=')
verse(s,10,189,
'Og’n:e Las-:e se:s drog:s ut:e sin:s,s to-:e le-:s,s kniv,:e','=',
'og:e køyr-:e de’n:e inn:e i:s,s Mas-:e ses:s,s liv.:e',
'«Au,:e au!»:e sa:s ’n:s Mass.:s',
'«No:s æ:s du:s dau!:e sa’n:s,s Lass.:e','=')

s=song('haugebonden',[0,8,16,24,32.5,42,46.25,54],[4])
verse(s,1,113)
verse(s,2,113,
'~:e Det:q var:e den:e hei-:q la-:e ge:e jol-:e,e ef-:e tas-:e kveld,:q,e',
'at:e bon-:e den:e vil-:e le:e av:e,e hen-:e te:e kran-:q sar,:h ~:e',
'og:e som:q han:e,e kom:e,e seg:e åt:e bak-:q ko:e,e nord,:dq',
'då:e høyr-:e de:e han:e koss:e hau-:e ge-:e bon-:e den:e dan-:q sa.:dh','=','=','=')
verse(s,3,113,
'~:e «Høy-:q re:e du:e det,:q du:e,e go-:e de:e bon-:e de:e sjav,:q,e',
'kvi:e tuk-:e tar:e du:e kje:e dreng-:e,e ji-:e ne:e di-:q ne;:h ~:e',
'd’er:e al-:q li:e så:e hei-:e,e lag:e ein:e jol-:q ef-:e tas-:e kveld,:dq',
'dei:e stu-:e kar:e ei:e i:e hal-:e,e li-:e ne:e mi-:q ne.:dh','=','=','=')
verse(s,4,113,
'D’er:e al-:q li:e så:e hei-:q lag:e ein:e jol-:e,e ef-:e tas-:e kveld,:q,e',
'dei:e stu-:q kar:e,e ei:e,e i:e min:e skå-:q le;:h ~:q',
'ha’:q det:e kje:e vor-:e,e i:e fyrr:e go-:e de:e bon-:e den:e sjav,:dq',
'dei:e ha’:e,e silt:e mist:e høyrs-:e,e li:e og:e må-:q let.:dh','=','=','=')
verse(s,5,114,
'Dei:e gå-:q vo:e,e meg:q så:e,e så-:e,e re:e,e slag:q,e',
'ut:e av:q dei:e,e syl-:e,e var:e,e kru-:q se;:h ~:q',
'ha’:q det:e kje:e vor-:e,e i:e fyr:e go-:e de:e bon-:e den:e sjav,:dq',
'dei:e ha’:e,e silt:e,e rømt:e,e ut-:e or:e hu-:q set.:dh','=','=','=')
verse(s,6,114,
'Dei:e gå-:q vo:e,e meg:q så:e,e vond:e,e ein:e,e styng:q,e',
'ut:e av:q dei:e,e syl-:e,e var:e,e spjo-:q te;:h ~:q',
'ha’:q det:e kje:e vor-:e,e i:e fyr:e go-:e de:e bon-:e den:e sjav,:dq',
'eg:e sil-:e,e le:e ha:e støytt:e,e att:e i:e mo-:q te.:dh','=','=','=')
verse(s,7,114,
'Dei:e gå-:q vo:e,e meg:q så:e,e vond:e,e ein:e,e styng:q,e',
'ut:e av:q dei:e,e syl-:e,e var:e,e kni-:q ve;:h ~:q',
'ha’:q det:e kje:e vor-:e,e i:e fyr:e go-:e de:e bon-:e den:e sjav,:dq',
'dei:e ha’:e,e silt:e,e mist:e,e dei-:e res:e li-:q vet.»:dh','=','=','=')
verse(s,8,114,
'«Å:e du:q hev:e,e vor-:q i:e ut:e på:e,e mi-:e ne:e skip,:q,e',
'og:e det:q u-:e ti:e år-:e,e i:e dei:e åt-:q te!:h ~:e',
'Og:e in-:q gjo:e skips-:e lei-:e ge:e hev:e eg:e fen-:q gji:e av:e deg,:dq',
'og:e en-:e,e då:e gjeng:e bå-:e,e ten:e på:e bot-:q te.:dh','=','=','=')
verse(s,9,114,
'Å:e du:q hev:e,e siglt:q i:e,e fem-:e,e ten:e,e år:q,e',
'ut:e på:q min:e,e Falk-:e,e kjen:e,e fri-:q de;:h ~:q',
'in-:q gjo:e skips-:e lei-:e ge:e hev:e eg:e fen-:q gji:e av:e deg,:dq',
'det:e tyk-:e,e kjest:e meg:e len-:e,e gje:e å:e bi-:q e.»:dh','=','=','=')
verse(s,10,114,
'~:e «No:q hev:e eg:e vor-:q i:e i:e al-:e le:e des-:e se:e år:q,e',
'ut:e på:q di-:e ne:e grun-:e,e nar:e så:e len-:q gje;:h ~:q',
'In-:q gjo:e skips-:e lei-:e,e ge:e så:e hev’:q e:e du:e kravt,:dq',
'og:e in-:e,e gjo:e så:e hev’:e,e e:e du:e fen-:q gji.:dh','=','=','=')
verse(s,11,114,
'~:e Høy-:q re:e du:e det,:q du:e,e go-:e de:e bon-:e de:e sjav,:q,e',
'kvi:e krev:q du:e,e in-:e,e gjo:e skips:e lei-:q ge?:h ~:q',
'Alt:q det:e som:e eg:e,e hev:e,e siglt:q i:e,e år,:dq',
'det:e hev:e,e eg:e,e siglt:e,e på:e di:e ei-:q ge.:dh','=','=','=')
verse(s,12,114,
'Men:e gakk:q du:e,e deg:q i:e,e frem-:e,e re:e,e stavn,:q,e',
'der:e finn’:q e:e du:e go-:e,e de:e,e krå-:q sir;:h ~:q',
'der:q skò:e du:e fin-:e,e ne:e,e gull-:q kis-:e ta:e mi,:dq',
'og:e lyk-:e,e je-:e len:e stend:e,e u-:e ti:e lå-:q se.:dh','=','=','=')
verse(s,13,114,
'~:e Der:q stend’:e e:e ne-:q di:e ei:e syl-:e,e var-:e,e skål,:q,e',
'ho:e stend:q på:e,e fjo-:e,e rom:e gull:e fò-:q to;:h ~:q',
'al-:q li:e kjem:e bon-:e,e den:e i:e ska-:q den:e så:e stor,:dq',
'ho:e løy-:e,e ser:e han:e ei:e,e or:e,e bo-:q to.:dh','=','=','=')
verse(s,14,114,
'Og:e der:q ligg:e,e ne-:q di:e den:e mut-:e,e tu-:e len:e blå,:q,e',
'du:e mak-:q jen:e,e al-:e,e li:e kan:e fin-:q ne;:h ~:q',
'den:q sau-:e ma:e Lin-:e,e de-:e skjær,:e dot-:q ter:e,e mi,:dq',
'då:e ho:e,e var:e,e fes-:e,e tar:e,e kvin-:q ne.:dh','=','=','=')
verse(s,15,114,
'Og:e der-:q u-:e ti:e ligg’:q e:e den:e kå-:e,e pa:e,e raud,:q,e',
'er:e sau-:q ma:e med:e gull:e,e det:e,e rei-:q ne;:h ~:q',
'den:q kom:e,e al-:e,e li:e på:e Mål-:q frids:e,e bak,:dq ~:e',
'ber-:e,e re:e,e jo-:e le-:e dag-:e jen:e ei-:q ne.:dh','=','=','=')
verse(s,16,114,
'Og:e der-:q u-:e ti:e ligg’:q e:e ein:e silk-:e,e je-:e,e serk,:q,e',
'er:e stik-:q ka:e i:e lil-:e,e jur:e og:e kran-:q sar;:h ~:q',
'den:q kom:e,e al-:e,e li:e på:e Mål-:q frids:e,e bak,:dq ~:e',
'ber-:e re:e jo-:e le-:e dag-:e,e jen:e ho:e dan-:q sar.:dh','=','=','=')
verse(s,17,115,
'~:e Eg:q skò:e deg:e gje-:q va:e ein:e myl-:e,e lar-:e,e dam,:q,e',
'der:e gjeng’:q e:e dei:e fem-:e,e ten:e par:e kven-:q nar;:h ~:q',
'stol-:q pa-:e ne:e er:e,e ut-:e av:e kvi-:q te:e kvals-:e bein,:dq',
'og:e slok-:e,e jet:e av:e har-:e,e da-:e ste:e jen-:q net.:dh','=','=','=')
verse(s,18,115,
'~:e Mål-:q frid:e,e hei-:q ter:e,e ko-:e,e na:e,e mi,:q,e',
'og:e må-:q gjen:e min:e hei-:e,e ter:e,e Trau-:q ste;:h ~:q',
'sjav:q så:e,e hei-:e,e ter:e eg:e go-:q de:e Gull-:e stein,:dq',
'eg:e bur:e,e her:e,e opp:e,e un-:e de:e brau-:q to.:dh','=','=','=')
verse(s,19,115,
'~:e Lun-:q den:e,e hei-:q ter:e,e gar-:e,e den:e,e min,:q,e',
'han:e ligg:q her:e,e opp:e,e un-:e de:e li-:q e;:h ~:q',
'sjav:q så:e,e hei-:e,e ter:e eg:e go-:q de:e Gull-:e stein,:dq ~:e',
'der-:e,e av:e gjeng:e seg-:e,e nir:e så:e vi-:q de.»:dh','=','=','=')

s=song('agnusdei',[0,9,16.5,25,41,56],[3])
verse(s,1,118)
verse(s,2,118,
'~:e Ho:e tok:q det:q bå-:q net:e og:e bar:q det:q heim,:q,q','=',
'dei:e kal-:q la:e det:e un-:q gan:q Ag-:q nus-:q dei.:q,q','=','=')
verse(s,3,119,
'~:q Al-:q le:e Guds:e en-:q gla-:e ne:e slo-:q ge:q leik,:q,q','=',
'~:e stur’:q e:e sat:e un-:q gan:q Ag-:q nus-:q dei.:q,q','=','=')
verse(s,4,119,
'~:q Fram:q kom:q Ma-:q ri-:e a:e plo-:q me-:q kinn::q,q','=',
'«Kvi:e sit’:q e:e du:e stur,:q sæ-:e le:e gud-:q son:q min?»:q,q','=','=')
verse(s,5,119,
'~:e «Det:e er:q kje:q und-:q rands:e eg:e stu-:q re:q må::q,q','=',
'~:e få’:q er:e og:e mo’:q er:e i:e von-:q do:q står.»:q,q','=','=')
verse(s,6,119,
'~:q «Løys:h så:q di:q mo’:q er:e or:e van-:q de,:q','=',
'og:e lat:h din:q,q fa-:q ren:q stan-:q de!»:q','=','=')
verse(s,7,119,
'~:e «Å:e nei,:h når:q,q eg:q måt-:e te:e rå’:q e,:q','=',
'då:e vil-:h le:q eg:q løy-:q se:e dei:e bå-:q e.»:q','=','=')
verse(s,8,119,
'~:q «Høy-:q rer:e du:e sæ-:q le:q gud-:q son:q min::q,q','=',
'~:e løys:q så:q inn:q att:e for:e el-:q dri:q di’!»:q,q','=','=')
verse(s,9,119,
'~:q Al-:q le:e Guds:e en-:q gla-:e ne:e slo-:q ge:q leik,:q,q','=',
'~:e fy-:e re:e dan-:e sar:e un-:q gan:q Ag-:q nus-:q dei.:q,q','=','=')

s=song('terningspelet',[0,4.25,8,12.5,16.5,24,32],[4])
verse(s,1,140)
verse(s,2,140,
'«Å:e høyr:de du:s fa-:de gre:s un-:de ger-:s svein:de',
'leik:s tav-:de le-:s bord:de med:s meg!»:dq',
'«Eg:e he-:de ve:s in-:de kje:s rau-:de dan:s gull:de',
'å:s set-:de ja:s opp:de mot:s deg.»:dq ~:e','=','=')
verse(s,3,140,
'«Du:e set-:de je:s inn:de din:s go-:de de:s hatt,:de ~:s',
'enn:de om:s han:de er:s grå!:dq',
'Så:e set:de eg:s opp:de mi:s per-:de le-:s snor,:de',
'freist:s om:de du:s ho:de kan:s få!»:dq ~:e','=','=')
verse(s,4,140,
'Då:e fyrs-:de te:s gong:de gull-:s ter-:de nin-:s gen:de',
'på:s tav-:de le-:s bor-:de det:s rann,:dq ~:e',
'un-:de ger-:s svei-:de nen:s ta-:de pa:s han,:de',
'og:s stol-:de te:s jom-:de fru:s vann!:dq ~:e','=','=')
verse(s,5,140,
'«Å:e høyr:de du:s go-:de de:s un-:de ger-:s svein,:de',
'leik:s tav-:de le-:s bord:de med:s meg!»:dq',
'«Eg:e he-:de ve:s in-:de kje:s rau-:de dan:s gull:de',
'å:s set-:de ja:s opp:de mot:s deg.»:dq ~:e','=','=')
verse(s,6,140,
'«Di:e kap-:de pe:s set:de du:s opp:de mot:s meg,:de',
'med:s rau-:de de:s sno-:de rer:s på,:dq',
'så:e set:de eg:s opp:de min:s ring:de av:s gull,:de',
'freist:s om:de du:s han:de kan:s få!»:dq ~:e','=','=')
verse(s,7,140,
'«Då:e an-:de dre:s gong:de gull-:s ter-:de nin-:s gen:de',
'kring:s tav-:de le-:s bor-:de det:s rann.:dq ~:e',
'un-:de ger-:s svei-:de nen:s ta-:de pa:s han:de',
'og:s stol-:de te:s jom-:de fru:s vann!:dq ~:e','=','=')
verse(s,8,140,*s['verses'][1]['lines'])
verse(s,9,140,
'«Du:e set-:de je:s di-:de ne:s ho-:de sor:s inn,:de',
'og:s di-:de ne:s fer-:de da-:s skor.:dq',
'Så:e set:de eg:s opp:de alt:s det:de eg:s hev,:de',
'mi:s æ-:de re:s og:de mi:s tru!»:dq ~:e','=','=')
verse(s,10,140,
'Då:e tred-:de je:s gong:de gull-:s ter-:de nin-:s gen:de',
'kring:s tav-:de le-:s bor-:de det:s rann,:dq ~:e',
'stol-:de te:s jom-:de fru:s ta-:de pa:s ho,:de',
'og:s un-:de ger-:s svein:de han:s vann.:dq ~:e','=','=')
verse(s,11,140,
'~:e «Høyr:de du:s go-:de de:s fer-:de da-:s svein,:de ~:s',
'skund:de deg:s bort:de frå:s meg.:dq',
'Dei:e sylv-:de,s bud-:de de:s kni-:de var:s to,:de',
'dei:s vil:de eg:s gje-:de va:s deg.»:dq ~:e','=','=')
verse(s,12,140,
'«Dei:e sylv-:de,s bud-:de de:s kni-:de var:s to:de',
'dei:s fær:de eg:s når:de eg:s kan.:dq',
'Men:e eg:de vil:s ha:de den:s jom-:de fru:s ven,:de',
'eg:s med:de gull-:s ter-:de ning:s vann!»:dq ~:e','=','=')
verse(s,13,140,
'~:e «Høyr:de du:s go-:de de:s fer-:de da-:s svein:de ~:s',
'skund:de deg:s bort:de frå:s meg.:dq',
'Dei:e silk-:de je-:s sau-:de ma:s skjor-:de ter:s to,:de',
'dei:s vil:de eg:s gje-:de va:s deg.»:dq ~:e','=','=')
verse(s,14,141,
'«Dei:e silk-:de je-:s sau-:de ma:s skjor-:de ter:s to:de',
'dei:s fær:de eg:s når:de eg:s kan.:dq',
'Men:e eg:de vil:s ha:de den:s jom-:de fru:s ven,:de',
'eg:s med:de gull-:s ter-:de ning:s vann!»:dq ~:e','=','=')
verse(s,15,141,
'~:e «Høyr:de du:s go-:de de:s fer-:de da-:s svein,:de ~:s',
'skund:de deg:s bort:de frå:s meg.:dq',
'Min:e kvi-:de te:s hest:de og:s dy-:de re:s sal:de',
'så:s vil:de eg:s gje-:de va:s deg.»:dq ~:e','=','=')
verse(s,16,141,
'«Din:e kvi-:de te:s hest:de og:s dy-:de re:s sal:de ~:s',
'fær:de eg:s når:de eg:s kan.:dq',
'Men:e eg:de vil:s ha:de den:s jom-:de fru:s ven,:de',
'eg:s med:de gull-:s ter-:de ning:s vann!»:dq ~:e','=','=')
verse(s,17,141,
'~:e «Høyr:de du:s go-:de de:s fer-:de da-:s svein,:de ~:s',
'skund:de deg:s bort:de frå:s meg.:dq',
'Mitt:e slott:de og:s mi-:de ne:s fes-:de,s te,:de',
'dei:s vil:de eg:s gje-:de va:s deg.»:dq ~:e','=','=')
verse(s,18,141,
'«Ditt:e slott:de og:s di-:de ne:s fes-:de,s te,:de',
'dei:s fær:de eg:s når:de eg:s kan.:dq',
'Men:e eg:de vil:s ha:de den:s jom-:de fru:s ven:de',
'eg:s med:de gull-:s ter-:de ning:s vann!»:dq ~:e','=','=')
verse(s,19,141,
'Prin:e ses-:de sa:s si-:de ne:s hen-:de der:s vreid:de',
'og:s gret:de så:s mang:de ei:s tår.:dq',
'«Gud:e trøys-:de te:s meg:de for:s fat-:de tig-:s svein:de',
'som:s eg:de til:s brud-:de gom:s får!»:dq ~:e','=','=')
verse(s,20,141,
'Og:e un-:de ger-:s svein:de i:s gar-:de den:s står:de',
'med:s hjelm:de og:s skjold:de og:s sverd.:dq',
'«Du:e får:de den:s bes-:de te:s fes-:de tar-:s mann,:de',
'du:s no-:de ka:s tid:de var:s verd.:dq ~:e','=','=')
verse(s,21,141,
'Nei,:e eg:de er:s in-:de gen:s fat-:de tig-:s svein:de',
'om:s enn:de det:s tyk-:de kjest:s så.:dq',
'Eg:e er:de den:s gje-:de vast:s kon-:de ge-:s son,:de',
'som:s so-:de li:s ski-:de ne:s på.»:dq ~:e','=','=')
verse(s,22,141,
'Med:e krun’:de av:s gull:de han:s ri-:de der:s no:de',
'rett:s fram:de til:s brud-:de laups-:s gård.:dq',
'Med:e rau-:de de:s ro-:de sor:s flet-:de tar:s ho:de',
'sitt:s ve-:de ne:s gu-:de le:s hår.:dq ~:e','=','=')

s=song('stigelin',[0,12,24,36,48],[2])
s['pitch_review']='Side 149 forklarer at første tone somme stader blir halden i to slag i staden for sløyfa. Dei konkrete haldetonane er registrerte i pitches; andre tonar følgjer den trykte melodien. Uspesifisert G-alternativ i takt 15 er ikkje lagt inn.'
verse(s,1,148)
verse(s,2,148,
'Å:q da:dq vi:e nå:q kom:h te:q Sti-:dq ge-:e lins:q port,:h',
'der:q spæ-:q lla:q ei:q hind:q og:q der:q dain-:q sa:q æn:q hjort.:h','=',
'der:q spæ-:q lla:q ei:q hind:q og:q der:q dain-:q sa:q æn:q hjort.:h',
 pitches={'4':'G4','7':'A4'})
verse(s,3,148,
'Å:q da:dq vi:e nå:q kom:h te:q Sti-:dq ge-:e lin:q inn,:h',
'fer:q gylt:q va:q nå:q veg-:q gjin,:q ja:q roin-:q ten:q om:q kreng.:h','=',
'fer:q gylt:q va:q nå:q veg-:q gjin,:q ja:q roin-:q ten:q om:q kreng.:h',
 pitches={'4':'G4','7':'A4'})
verse(s,4,148,
'Å:q gol-:q vet:q det:q va:q nå:q tå:q mar-:q,q mor:q stæn,:h',
'og:q lof-:q tet:q det:q va:q nå:q tå:q kvi-:q te-:q kvals:q bæn.:h','=',
'og:q lof-:q tet:q det:q va:q nå:q tå:q kvi-:q te-:q kvals:q bæn.:h')
verse(s,5,148,
'Å:q bor-:q det:q det:q va:q nå:q tå:q æk-:q,q je:q rot,:h',
'og:q bord-:q stoln:q hain:q va:q nå:q tå:q kver-:q vil-:q ved:q gjord.:h','=',
'og:q bord-:q stoln:q hain:q va:q nå:q tå:q kver-:q vil-:q ved:q gjord.:h')
verse(s,6,148,
'Å:q duk-:q jen:q hain:q va:q nå:q tå:q selk-:q,q je:q oill,:h',
'og:q tal-:q li-:q kain:q va:q nå:q tå:q pu-:h re:q goill.:h','=',
'og:q tal-:q li-:q kain:q va:q nå:q tå:q pu-:h re:q goill.:h',
 pitches={'19':'E4','43':'A4'})
verse(s,7,149,
'Å:q Sti-:dq ge-:e lin:q inn:q,q på:q bor-:q,q det:q sprang,:h',
'og:q bå-:q e:q sølv:q kain-:q nåinn:q hain:q hilt:q i:q si:q hainn.:h','=',
'og:q bå-:q e:q sølv:q kain-:q nåinn:q hain:q hilt:q i:q si:q hainn.:h')
verse(s,8,149,
'Å:q Sti-:dq ge-:e lin:q klap-:q pa:q på:q dy-:q,q nå:q blå::h',
'Litl:q dråk-:q ja,:q litl:q dråk-:q ja:q ska:q sit-:q ta:q der:q på.:h','=',
'litl:q dråk-:q ja,:q litl:q dråk-:q ja:q ska:q sit-:q ta:q der:q på.:h')

s=song('heming-og-harald-kongjen',[0,4.5,8.5,12,16.5,22],[4])
verse(s,1,153)
verse(s,2,153,
'~:e Ha-:e rald:e sit’:s e:s på:e brei-:e om:e ben-:e kje,:e',
'ser:s i-:s vi:e al-:e le:s si’:s svei-:q nar::e ~:e',
'«Eg:e veit:e in-:e kje:e li-:e kjen:e min:e',
'i:e des-:e se:e fø’:e es:e hei-:q mar!»:q','=')
verse(s,3,153,
'~:e Til:e så:e sva-:e ra:e li-:s ten:s små-:e dreng-:s jen,:s',
'han:e var:e så:e snøgg:e i:s,s må-:q let::e ~:e',
'«Eg:e veit:e meg:e ei:e av-:e rings-:e kjem-:s pe:s',
'som:e vri’:e e:e vatn:s,s or:e stå-:q let.:q','=')
verse(s,4,154,
'~:e Så:e er:e hes-:s ten:s åt:e He-:e min-:e gjen,:e',
'hòr:e du:s han:s i:e veg-:e gjin’:s,s mø-:q ter::e',
'han:e er:e som:e or-:s men:s i:e au-:e go:e sjå,:e',
'og:e el-:e den:s or:s na-:e so:e frø-:q ser.»:q','=')
verse(s,5,154,
'~:e Det:e var:e Ha-:e rald:e kong-:e,e jen,:e',
'han:e u-:e ti:e na-:e sa-:s ne:s frøy-:q ner::e ~:e',
'«Le-:e ver:s eg:s dag:e et-:s ter:s den-:e ne:e not-:e ti,:e',
'kjem-:e pa:s den:s skò:e eg:e røy-:q ne!»:q','=')
verse(s,6,154,
'Så:e vatt:e dei:e opp:e sitt:e silk-:e je-:e segl:e',
'så:e hågt:s i:s for-:e gyl-:e te:s,s rå,:dq',
'dei:e let:q kje:e på:e bun-:e kjen:e strju-:e ke:s',
'fyrr:s As-:e laks-:e lan-:e det:s dei:s såg.:h','=')
verse(s,7,154,
'~:e As-:e lak:e stend:e i:e lofts-:e,e svå-:e li,:e',
'ser:e seg:e ut:e så:s,s vi-:q de::e',
'«Eg:e ser:e så:e man-:s ge:s dei:e or-:e logs-:e skip:e',
'åt:e lan-:e de:e mu-:e ne:s dei:s skri-:q de.:q','=')
verse(s,8,154,
'~:e Sit:e no:e hei-:e me,:e son-:e en:e min,:e',
'og:e drikk:e den:e mjøyr:e med:s,s mø-:q yo;:q',
'eg:e gjeng:e meg:e til:e stran-:e de:e ned:e',
'å:e sjå:e på:s dei:s gyl-:e te:e flø-:q yo.»:q','=')
verse(s,9,154,
'~:e Det:e var:e Ha-:e rald:e kong-:e,e jen,:e',
'han:e spring:e der:e fysst:e på:s,s land::dq ~:e',
'«Høy-:e re:s du:s mann,:e på:e vol-:e len:e gjeng,:q',
'sei:e du:s ditt:s ret-:e te:e namn!»:h','=')
verse(s,10,154,
'~:e «Du:e meg:e spør:e og:e eg:e deg:e sva-:e rar,:e',
'ti-:s kje:s du:e det:e no-:s ken:s mun::dq ~:e',
'As-:e lak:e bon-:e den:s så:s hei-:e ter:e eg,:e',
'og:e He-:e ming:s min:s yng-:e ste:e son.»:h','=')
verse(s,11,154,
'~:e Det:e var:e He-:e ming:e un-:e,e ge,:e',
'han:e tot-:s te:s det:e in-:e gjen:s,s van-:q de::e ~:e',
'sa-:e lar:e han:e ut:e fljo-:e te:e fò-:e len:s',
'og:s ri:e seg:e ned:e til:e stran-:q de.:q','=')
verse(s,12,154,
'~:e «Gud:e,e be’:s re:s deg,:e son-:e en:e min,:e',
'kvi:e sit:s du:s kje:e hell’:e e:s,s hei-:q me?:e',
'D’er:e bet’:e e:e blaug:e hell:e å-:e bru-:e klaug,:q',
'hel-:e så:s er:s god:e å:e gøy-:q me.»:q','=')
verse(s,13,154,
'~:e «Høy-:s re:s du:e det,:e min:e sæ-:e le:e fa-:e ren,:s',
'du:s tek’:s e:s deg:e in-:e gjo:s,s sut::dq ~:e',
'eg:e er:e ko-:e men:s or:s bån-:e do-:e men,:e',
'min:e hes-:e ten:e ri:e eg:e ut.»:h','=')
verse(s,14,154,
'«Det:e høy-:s rer:s eg:e på:e deg,:e He-:e min-:e gjen,:e',
'du:e lys-:s ter:s no:e med:e meg:s,s stri-:q de;:e ~:e',
'møt:e meg:s i:s mor-:e go:s på:s leik-:e vol-:e len,:e',
'når:e so-:e li:s ho:s ryr:e i:e li-:q e!»:q','=')
verse(s,15,154,
'~:e Det:e var:e år-:s le:s om:e mor-:e go-:e nen,:q',
'so-:s li:s ho:e ryr:e på:s,s tin-:q de,:e ~:e',
'fus’:e e:s var:s un-:e ge:e He-:e min-:e gjen:q',
'Ha-:e rald:e kong-:s jen:s å:e fin-:q ne.:q','=')
verse(s,16,154,
'~:e Dei:e prøvdest:e ut-:e på:e leik-:e vol-:e len,:q',
'so-:s li:s ho:e ryr:e på:s,s top-:q po,:e',
'dei:e kun-:e ne:e kje:e kvòr:e a-:e re:e hø-:e ve,:e',
'pi-:e li-:s ne:s møt-:e test:s med:s od-:q do.:q','=')
verse(s,17,154,
'~:e Dei:e prøvdest:e ut-:e på:e leik-:e vol-:e len,:q',
'bro-:s tu:s på:e i-:e mi-:s se:s mod-:q do;:e ~:e',
'fem-:e ten:e skot:e i:e ei-:e nom:e ta-:e kje:e',
'al-:e le:e høv-:e dest:s i:s od-:q do.:q','=')
verse(s,18,155,
'«Det:e ser:e eg,:e un-:e ge:e He-:e min-:e gjen,:e',
'at:e du:e er:e gu-:e ten:s,s snjal-:q le,:e ~:e',
'du:e skò:e skjo-:e te:e val-:e,e nò-:e ti:e',
'av:e din:e bro-:e rens:e skal-:q le!»:q','=')
verse(s,19,155,
'~:e «Skò:e eg:e skjo-:e te:e val-:e,e nò-:e ti:e',
'av:e min:e bro-:e rens:s,s skal-:q le,:e ~:e',
'så:e skò:e kong-:e jen:e nest’:e e:e stan-:e de:s',
'og:s sjå:e hoss:e ly-:e ti-:s ne:s fal-:q le.:q','=')
verse(s,20,155,
'~:e Du:e tar:e in-:s kje,:s min:e sæ-:e le:e bro’:e er,:e',
'stan-:e de:e blå:e og:s,s bleik,:dq',
'men:e statt:e du:e un-:e de:e val-:e,e nò-:e ti,:s',
'og:s statt:e bå’:e rak:e og:e keik.»:h','=')
verse(s,21,155,
'~:e Det:e var:e He-:e ming:e un-:e,e ge,:e',
'han:e ha’:s ful-:s la:e skot:e i:s,s fyrr;:dq ~:e',
'ein:e lu-:s ten:s att:e i-:s vi:s her-:e di:e datt,:e',
'den:e a-:e re:s låg:s att’:e e:e kyrr.:h','=')
verse(s,22,155,
'~:e Ha-:e rald:e ta-:s la:s til:e He-:e min-:e gjen::e',
'«Med:e bo-:e gjen:e er:e du:s,s røynd’:q e.:e ~:e',
'Men:e hot:e vil-:e le:s du:s med:e den:e pi-:e li:s',
'som:s du:e or:e dog-:e ge-:s ri:s løyn-:q de?»:q','=')
verse(s,23,155,
'~:e «Ha’:e eg:e sko-:s ti:s min:e bro-:e,e ren,:q',
'ha’:s det:s så:e il-:e le:s,s hendt,:dq ~:e',
'så:e ha’:e den-:e ne:e blan-:e ke:e pi-:e li:e',
'gje-:e nom:s deg,:s Ha-:e rald,:s sill’:s rent!»:h','=')
verse(s,24,155,
'«Det:e ser:e eg:e på:e deg,:e He-:e min-:e gjen,:e',
'du:e vil:s in-:s kje:e la-:e ta:s det:s fal-:q le::e ~:e',
'du:e skò:e ren-:e ne:e fjel-:e let:e det:e',
'som:e dreng-:e ji-:s ne:s Sna-:e ra:e kal-:q le!»:q','=')
verse(s,25,155,
'~:e «Skò:e eg:e løy-:e pe:e fjel-:e let:e det:e',
'som:e dreng-:s ji-:s ne:e kal-:e le:s,s Sna-:q ra,:e',
'så:e skò:e du,:e kong-:e jen,:e un-:e de:e stan-:e de:s',
'og:s sjå:e hos-:s se:s eg:e mun:e fa-:q ra.»:q','=')
verse(s,26,155,
'~:e He-:e min-:s gjen:s ren-:e de:e Sna-:e ra-:e fjel-:e let,:e',
'skii:s,s dei:e skrei:e i:s,s kring-:q le,:e ~:e',
'det:e tot-:s te:s al-:e le:s som:s såg:e der-:e på:e',
'som:e stjøn-:e nun’:e ra-:e pa:s av:s him-:q le.:q','=')
verse(s,27,155,
'~:e He-:e min-:s gjen:s ren-:e de:e Sna-:e ra-:e fjel-:e let,:e',
'skii:e,e skrall:e på:s,s skræ-:q e,:e ~:e',
'treiv:e ’n:s i:s kong-:e jens:e ak-:e sel-:e bein,:e',
'reiv:e sund’:e e:s hass:s i-:e vi:e kle’:q e.:q','=')
verse(s,28,155,
'~:e He-:e min-:s gjen:s ren-:e de:e Sna-:e ra-:e fjel-:e let,:e',
'skii:e,e skrall:e på:s,s snjor,:dq ~:e',
'treiv’n:e,s i:s kong-:e jens:e ak-:e sel-:e bein,:e',
'så:e na-:e sa-:s ne:s gruv-:e la:s i:s jord.:h','=')
verse(s,29,155,
'~:e Det:e var:e He-:e ming:e un-:e,e ge,:q',
'ven-:s der:s seg:e att’:e e:s på:s lei::dq ~:e',
'«Tiss:e du:e ha-:e va:s for:s li-:e te:e fen-:e gji,:s',
'så:s hev:e eg:s ’a:s råd:e til:e meir!»:h','=')
verse(s,30,155,
'~:e He-:e ming:e stig’:s e:s på:e eik-:e je-:e ski-:e o,:e',
'ren-:s ner:s han:e nord:e i-:s vi:s hei-:q e::e ~:e',
'al-:e le:e spør’:e e:s og:s in-:e gjen:e veit,:q',
'hò-:e re:e dreng-:e jen:s er:s hei-:q me.:q','=')
verse(s,31,155,
'~:e He-:e ming:e stig’:s e:s på:e eik-:e je-:e ski-:e o,:e',
'ren-:s ner:s seg:e nord:e i-:s vi:s hau-:q ge,:e ~:e',
'al-:e le:e spør’:e e:s og:s in-:e gjen:e veit,:e',
'hò-:s re:s dreng-:e jen:s er:s lag-:e jen:e dau-:q de.:q','=')

s=song('bendik-og-arolilja',[0,9,16,25,32,44],[4])
verse(s,1,144)
verse(s,2,144,
'~:q Ben-:q dik:e,e rid:q åt:e,e Sø-:q lon-:q do,:q ~:q',
'vil-:q le:e han:e sko-:q a:e,e viv;:h ~:q',
'han:q var:q in-:e kje:e la-:q gje:e til:e att’:dq e:e ko-:q ma,:q',
'di-:q fyr:e så:e let:q han:e,e liv.:h ~:q','=')
verse(s,3,144,
'~:q Han:q var:e,e in-:q kje:e i:e ko-:q nungs-:q gar-:q de:q',
'meir:q hell:e,e må-:q nar:e,e tvo;:h ~:q',
'han:q la:q seg:e,e i:q med:e,e kong-:dq jens:e dot-:q ter:q',
'i:q så:e,e stor:q els:e,e kog.:h ~:q','=')
verse(s,4,144,
'~:q Kong-:q jen:e,e bygg-:q jer:e gull:e brau-:q te-:q ne:q ~:q',
'bå-:q de:e,e brat-:q te:e og:e brei-:h e::q ~:q',
'«Den:q som:e,e to-:q re:e gull:e brau-:q te-:e ne:e trø-:q a:q',
'han:e skal:e et-:e ter:e von-:q dom:e,e lei-:h te!»:q','=')
verse(s,5,144,
'~:q Kong-:q jen:e,e bygg-:q jer:e gull:e brau-:q te-:q ne:q ~:q',
'bå-:q de:e,e brat-:q te:e og:e hå-:h ge::q ~:q',
'«Den:q som:e,e to-:q re:e gull:e brau-:q te-:e ne:e trø-:q a:q',
'han:q skal:e,e li-:q vet:e,e lå-:h te.»:q','=')
verse(s,6,144,
'~:q Til:q svò-:e ra:e raus-:q tan:e,e Ben-:q,q dik,:q',
'han:q stod:q ik-:e kje:e langt:q i:e,e frå::h ~:h',
'«Eg:dq,e to-:q re:e gull:e brau-:q te-:e ne:e trø-:q a:e',
'for:e u-:q ta:e,e kong-:q jens:e,e råd.»:h ~:q','=')
verse(s,7,144,
'Om:q dag-:q jen:e rid:e Ben-:q dik:e i:e skog-:q jen:q ut:q',
'og:q vei-:q der:e den:e vil-:q le:e,e hind,:h ~:q',
'om:q not-:q ti:e,e sø-:q ve:e han:e hjå:dq jom-:e fru-:q va:q',
'un-:q der:e det:e kvi-:q te:e,e lin.:h ~:q','=')
verse(s,8,144,
'Om:q dag-:q jen:e rid:e Ben-:q dik:e i:e skog-:q jen:q ut:q',
'og:q vei-:q der:e den:e vil-:q le:e,e rå,:h ~:q',
'om:q not-:q ti:e,e sø-:q ve:e han:e hjå:dq jom-:e fru-:q va:e',
'det:e gjeld’:q e:e hass:e li-:q vet:e,e på.:h ~:q','=')
verse(s,9,144,
'«Eg:q ti-:q kje:e så:e vent:q om:e ditt:e gu-:q le:q hår:q',
'som:q ep-:q li:e dei:e dryp:q på:e,e kvis-:h te:q ~:q',
'sæl:q er:e,e den:q som:e,e deg:dq må:e få,:q',
'gud:q bæ-:q re:e,e den:q som:e skò:e mis-:h se!»:q','=')
verse(s,10,144,
'«Eg:q ti-:q kje:e,e så,:q når:e eg:e sit:q hjå:q deg,:q',
'som:e eg:e sat:q u-:e ti:e sol-:q skin:e,e bjar-:h te;:q',
'når:q eg:q og:e,e du:q me:e,e skyl-:dq jast:e åt,:q',
'då:q riv-:q nar:e bå’:e hug:q og:e,e hjar-:h ta.»:q','=')
verse(s,11,144,
'«Eg:q ti-:q kje:e,e så,:q når:e eg:e sit:q hjå:q deg,:q',
'som:e eg:e sat:q u-:e ti:e sol-:q skin:e,e bjar-:h te;:q',
'når:q eg:q og:e,e du:q me:e,e fin-:dq nast:e att,:q',
'då:q gled-:q ast:e bå’:e hug:q og:e,e hjar-:h ta.»:q','=')
verse(s,12,144,
'~:q Inn:q kjem:e,e kong-:q jens:e,e li-:q ten:e små-:e dreng,:q ~:q',
'sei-:q e:e han:e ti-:q dend:e i:e frå::h ~:h',
'«Ben-:q dik:e,e trør:q gull:e,e brau-:dq te-:e ne:q',
'for:q u-:q ta:e,e kong-:q jens:e,e råd.»:h ~:q','=')
verse(s,13,145,
'~:q Det:q var:e,e kong-:q jen:e av:e Sø-:q lon-:q do,:q',
'han:q slær:q sin:e,e ne-:q ve:e i:e bord::h ~:h',
'«Ben-:q dik:e,e skò:q in-:e kje:e li-:dq vet:e njo-:q te,:e',
'om:e eg:q vann:e all:e verd-:q sens:e,e jord!:h ~:q','=')
verse(s,14,145,
'~:q Lun-:q de:e,e kyr-:q kje:e i:e Skå-:q,q ne:q ~:q',
'ho:q er:e,e tekt’:q e:e med:e bly::h ~:h',
'Ben-:q dik:e,e skò:q in-:e kje:e li-:dq vet:e njo-:q te,:e',
'om:e ho:q var:e tri:e gong-:q gjir:e,e ny!:h ~:q','=')
verse(s,15,145,
'~:q Lun-:q de:e,e kyr-:q kje:e i:e Skå-:q,q ne:q ~:q',
'ho:q er:e,e tekt’:q e:e med:e gull::h ~:h',
'Ben-:q dik:e,e skò:q in-:e kje:e li-:dq vet:e njo-:q te,:e',
'om:e ho:q var:e tri:e gong-:q gjir:e,e full!»:h ~:q','=')
verse(s,16,145,
'Dei:q bad:q fyr:e han:e un-:q ge:e,e Ben-:q,q dik:q',
'så:q man-:q ge:e som:e ha’:q e:e,e mål,:h ~:h',
'fug-:q len:e på:e vil-:q le:e,e kvis-:dq,e ten:q',
'og:q dy-:q ri,:e på:e skog-:q jen:e,e låg.:h ~:q','=')
verse(s,17,145,
'Dei:q bad:q fyr:e han:e un-:q ge:e,e Ben-:q,q dik:q ~:q',
'alt:q det:e som:e ha’:q e:e,e liv,:h ~:h',
'trei:q,e,e u-:q tor:e,e grø-:dq ne:e skog-:q jen:e',
'og:e blo-:q man’:e i:e fa-:q ger:e,e li.:h ~:q','=')
verse(s,18,145,
'Dei:q bad:q fyr:e han:e un-:q ge:e,e Ben-:q,q dik,:q ~:q',
'alt:q det:e som:e be-:q da:e,e kun-:h ne,:q ~:q',
'man-:q nen:e,e u-:q tor:e,e mann-:dq hei-:e men:q',
'og:q fisk-:q jen:e på:e hav-:q sens:e,e grun-:h nar.:q','=')
verse(s,19,145,
'~:q Inn:q kom:e ho:e Å-:q ro:e,e lil-:q,q ja,:q ~:q',
'falt:q fyr:e sin:e få’:q er:e på:e kne::h ~:h',
'«Høy-:q re:e du:e det,:q min:e,e sæ-:dq le:e få’:q er,:q',
'Ben-:q dik:e så:e gje-:q ve:e du:e me’!»:h ~:q','=')
verse(s,20,145,
'~:q «Gakk:q bort:e i-:e frå:q meg,:e,e Å-:q ro-:q lil-:q ja,:e',
'eg:e vil:q deg:e,e in-:q kje:e,e høy-:h re!:q',
'Det:q sa-:q mer:e så:e il-:q le:e mitt:e go-:dq de:e sverd:q',
'å:q rjo-:q dast:e i:e kven-:q de-:e,e drøy-:h re.»:h','=')
verse(s,21,145,
'~:q Inn:q kjem:e ho:e dan-:q ske:e,e dro-:q ning-:q ji,:q ~:q',
'tår-:q i-:e ne:e rann:q på:e,e kinn::h ~:q',
'«Eg:q bed:q deg:e,e kjæ-:q re:e,e her-:dq ren:e min,:q',
'at:q du:q vil:e,e vei-:q te:e meg:e bøn!:h ~:q','=')
verse(s,22,145,
'Du:q tok:q meg:e,e ut-:q av:e min:e få’:q ers:q gard:q',
'for:q u-:q ta:e min:e få’:q ers:e,e råd,:h ~:h',
'kvòr:q den:e,e bøn:q som:e,e eg:dq deg:e bad,:q',
'sil-:e le:e all-:q tid:e,e ve-:q ra:e,e ja.»:h ~:q','=')
verse(s,23,145,
'~:q «Kvòr:q den:e,e bøn:q som:e,e du:q meg:q bed,:q',
'skò:q all-:q tid:e,e ve-:q ra:e,e ja,:h ~:q',
'for:q u-:q ta:e,e Ben-:q dik:e sill’:e li-:dq vet:e njo-:q te::e',
'det:e gjeng:q eg:e,e al-:q li:e i:e frå!»:h ~:q','=')
verse(s,24,145,
'~:q Sun-:q nan:e,e fy-:q re:e,e kyr-:q,q kja:q',
'der:q laut:q han:e,e Ben-:q dik:e,e døy,:h ~:h',
'midt:q opp:e i:e hø-:q ge:e,e lof-:dq,e tet:q',
'der:q sprakk:q hass:e,e ve-:q ne:e,e møy.:h ~:q','=')
verse(s,25,146,
'~:q Sun-:q nan:e,e fy-:q re:e,e kyr-:q,q kja:q',
'der:q let:q han:e,e Ben-:q dik:e,e liv,:h ~:h',
'midt:q opp:e i:e hø-:q ge:e,e lof-:dq,e tet:q',
'der:q sprakk:q hass:e,e ve-:q ne:e,e viv.:h ~:q','=')
verse(s,26,146,
'~:q «Ha’:q eg:e,e visst:dq,e det-:q te:e i-:e gjår:q',
'at:q hug-:q jen:e ha’:e vo-:q ri:e så:e sterk,:h ~:h',
'in-:q kje:e ha’:e Ben-:q dik:e silt:e li-:dq vet:e lå-:q ti:e',
'fyr:e alt:q det:e i:e ver-:q di:e,e er!»:h ~:q','=')
verse(s,27,146,
'~:q Sva-:q ra:e,e dan-:q ske:e,e dro-:q ning-:q ji,:q',
'rann:q tå-:q rir:e på:e sylv-:q spen-:e te:e sko::h ~:h',
'«Gud:q for-:e,e lå-:q te:e deg,:e her-:dq ren:e min!:q',
'Et-:e te:e si-:q a:e,e er:q du:e,e god.»:h ~:q','=')
verse(s,28,146,
'Så:q la:q dei:e han:e Ben-:q dik:e,e nor-:q da:q kyr-:q kja:e',
'og:e Å-:q ro:e,e lil-:q ja:e,e sun-:h na,:q ~:q',
'det:q voks:e,e opp:q av:e,e dei-:dq ris:e gref-:q ti:e',
'tvo:e fag-:q re:e,e lil-:q je:e,e run-:h nar.:q','=')
verse(s,29,146,
'~:q Det:q voks:e,e opp:q av:e,e dei-:q ris:q gref-:q ti:e',
'tvo:e fag-:q re:e,e lil-:q je:e,e grei-:h nir;:q',
'dei:q krøk-:q test:e i:e hop:q i-:e vi:e kyr-:dq kje-:e dyn-:q ni,:e',
'der:e stend:q dei:e,e kong-:q jen:e åt:e mei-:h ne.:q','=')
verse(s,30,146,
'~:q Det:q voks:e,e opp:q av:e,e dei-:q ris:q gref-:q ti:e',
'dei:e fag-:q re:e tvo:e lil-:q je:e,e blo-:h mar;:q',
'dei:q krøk-:q test:e i:e hop:q i-:e vi:e kyr-:dq kje-:e svo-:q li,:e',
'der:e stend:q dei:e,e kong-:q jen:e til:e do-:h mar.:q','=')

s=song('knut-liten-og-sylvelin-i',[0,8.5,12,20,28],[1,3])
verse(s,1,135)
def kn(n,p,a,b):verse(s,n,p,a,'=',b,'=')
kn(2,135,'Dei:e ta-:q la:e så:e my-:q kje,:e dei:e ta-:q la:de så:s mangt,:h','og:e sumt:e,e var:e no:e ga-:e,e ma,:e og:e sumt:de,s var:de no:s sant.:dq')
kn(3,135,'~:e «Høy-:e rer:e du:e Knut:e li-:e ten,:e hot:e eg:e spør’:q e:de,s deg::h','~:e lys-:e,e ter:e du:e skif-:e,e te:e dei:e fò-:de,s lar:de med:s meg?»:dq')
kn(4,135,'~:e «Ja,:q skò:e eg:e skif-:q te:e dei:e fò-:q lar:de med:s deg::h','så:e vil:e eg:e ha-:e va:e dot-:e ter:e di:e i:e by-:de,s te,:de,s eg.»:dq')
kn(5,135,'~:e Kong-:q jen:e han:e sva-:q ra:e med:e spott:q og:de med:s håd::h','«Å:e al-:e,e li:e så:e tek:e,e eg:e no:e deg:de,s til:de,s måg!:dq')
kn(6,135,'~:e Skò:q kje:e mi:e dot-:q ter:e bli:e be’:q re:de,s gift,:h','~:e hell:e,e ho:e skò:e gan-:e,e ge:e i:e hes-:de,s te:de,s skift.»:dq')
kn(7,135,'Knut:e li-:q ten:e seg:e rei-:q ser:e frå:e kong-:q jens:de,s bord::h','«Å:e vis-:e,e se:e leg:e skò:e,e eg:e,e hev-:de,s ne:de dei:s ord!»:dq')
kn(8,135,'Knut:e li-:q ten:e han:e sa-:q lar:e ut:e gang-:q a-:de ren:s grå,:h','så:e ri’:e,e e:e han:e seg:e,e til:e,e Syl-:de,s ve-:de lins:s gård.:dq')
kn(9,135,'Han:e klap-:q pa:e på:e dyn-:q ni:e med:e fing-:q a-:de ne:s små::h','«Å:e statt:e,e no:e opp,:e Syl-:e ve-:e lin,:e skrei:e lo-:de,s ka:de i:s frå!»:dq')
kn(10,136,'~:e «Her:q er:e no:e in-:q gjen:e,e stev-:q ne:de,s lagt,:h','og:e in-:e,e gjen:e så:e slep-:e,e per:e eg:e inn:de,s om:de,s natt.»:dq')
kn(11,136,'Han:e klap-:q pa:e på:e dyn-:q ni:e med:e hans-:q kar:de på:s hand::h','«Du:e kjen-:e ner:e vel:e Knut:e li-:e,e ten,:e din:e fes-:de,s tar:de,s mann?»:dq')
kn(12,136,'~:e Syl-:q ve:e lin:e ha’:q på:e seg:e stak-:q kjen:de,s blå,:h','så:e skrei-:e,e dde:e ho:e lo-:e,e ku:e ne:e til:de,s og:de i:s frå.:dq')
kn(13,136,'~:e «At-:q ta:e fyr:e dyn-:q ni:e der:e stend:q ein:de gull:s stol,:h','~:e der:e skò:e du,:e Knut:e li-:e ten,:e set-:e je:e sylv-:de,s spen-:de te:s sko.:dq')
kn(14,136,'~:e At-:q ta:e fyr:e dyn-:q ni:e der:e er:q ein:de gull:s knapp,:h','~:e der:e skò:e du,:e Knut:e li-:e ten,:e heng-:e je:e hans-:de,s kar:de og:s hatt.»:dq')
kn(15,136,'~:e Skam:q få:e den:e ter-:q na,:e ho:e var:q dei:de kje:s god::h','ho:e stal:e,e bort:e Knut:e li-:e,e tens:e,e sylv-:de,s spen-:de te:s sko.:dq')
kn(16,136,'Så:e ha’:q e:e ho:e på:q seg:e,e kå-:q pa:de,s blå,:h','og:e av:e,e til:q kong-:e,e jen:e så:e mun-:de,s de:de ho:s gå.:dq')
kn(17,136,'«Her:e sit’:q e:e du:e kong-:e je:e drikk’:e e:e mjød:q og:de,s vin,:h','Knut:e li-:e,e ten:e han:e søv’:e,e e:e med:e dot-:de,s te-:de ri:s di.»:dq')
kn(18,136,'~:e Kong-:q jen:e han:e blei:q så:e,e il-:q le:de ved:s ord,:h','den:e bru-:e,e ne:q mjød-:e,e en:e han:e spil-:de,s te:de på:s bord.:dq')
kn(19,136,'~:e Kong-:q jen:e let:e ro-:e pa:e i-:e vi:e hei-:q le:de sin:s gård::h','~:e «Kle:e,e dikk-:e on,:e hov-:e,e menn,:e i:e bryn-:de,s ju-:de ne:s blå.:dq')
kn(20,136,'~:e Kjæ-:e re:e mi-:e ne:e hov-:q menn,:e kle:e dikk-:e on:e in-:de kje:s falskt,:h','eg:e kjen-:e,e ner:e Knut:e li-:e,e ten,:e den:e vå-:de,s ge:de,s hals!»:dq')
kn(21,136,'Dei:e ban-:q ka:e på:e dyn-:q ni:e med:e gla-:q vin:de og:s spjut::h','~:e «Er:e du:e der,:e Knut:e li-:e,e ten,:e du:e kjem’:de,s e:de vel:s ut!»:dq')
kn(22,137,'Knut:e li-:q ten:e,e ut:q gjen-:e nom:e vind-:q au-:de ga:s såg::h','han:e kun-:e ne:e kje:e sjå:e skog-:e,e jen:e fyr:e bryn-:de,s ju-:de ne:s blå.:dq')
kn(23,137,'~:e «Er:q de:e så:e man-:q ge:e så:e er:e de:e vel:de kje:s redd’,:h','så:e biar:e,e,e de:e vel:e,e til:e Knut:e li-:de,s ten:de blir:s kledd.»:dq')
kn(24,137,'Knut:e li-:q ten:e han:e ut:q gjen-:e om:e dyn-:q na-:de ne:s sprang,:h','han:e rud-:e,e de:e den:e veg-:e,e jen:e som:e fyrr:de,s var:de så:s trong.:dq')
kn(25,137,'Knut:e li-:q ten:e,e hog-:q gje:e til:e han:q gjor-:de dest:s mod,:h','til:e blo-:e,e det:e det:e stod:e,e i-:e vi:e sylv-:de,s spen-:de te:s sko.:dq')
kn(26,137,'Knut:e li-:q ten:e,e hog-:q gje:e til:e han:q blei:de,s trøytt,:h','han:e kun-:e ne:e kje:e sjå:e so-:e,e li:e fyr:e man-:de,s ne:de,s røyk.:dq')
kn(27,137,'Knut:e li-:q ten:e han:e stig’:q e:e på:e gang-:q a-:de ren:s grå::h','~:e «Eg:e,e vil:e til:e kong-:e,e jen:e og:e ve-:de,s ra:de hass:s måg.»:dq')
kn(28,137,'Knut:e li-:q ten:e han:e kom:q seg:e,e ri’:q and:de i:s gård,:h','~:e kong-:e,e jen:q u-:e,e te:e fyr:e ho-:de,s nom:de,s står.:dq')
kn(29,137,'~:e «Høyr:q du:e Knut:e li-:e ten,:e hot:e eg:e spør’:q e:de,s deg::h','~:e hòr:e,e er:e dei:e hov-:e,e menn:e eg:e sen-:de,s de:de til:s deg?»:dq')
kn(30,137,'~:e «Su-:e me:e ligg’:e e:e sju-:q ke,:e og:e su-:e me:e ligg’:de e:s sår’,:h','og:e su-:e,e me:e dei:e ligg’:e,e e:e på:e li-:de,s ke:de,s bår.»:dq')
kn(31,137,'Knut:e li-:q ten:e han:e ris-:q ter:e på:e blo’:q u-:de te:s sverd::h','~:e «Var:e,e du:e kje:e kong-:e,e jen,:e hot:e var:de,s du:de vel:s verd!»:dq')
kn(32,137,'Knut:e li-:q ten:e han:e ris-:q ter:e på:e blo’:q u-:de te:s kniv::h','~:e «Var:e,e du:e kje:e kong-:e jen,:e det:e ha’:e gul-:de,s li:de ditt:s liv!»:dq')
kn(33,137,'«Knut:e li-:q ten,:e du:e stil-:q ler:e ditt:e sylv-:q bug-:de ne:s sverd,:h','eg:e gjev:e,e deg:e mi:e dot-:e,e ter,:e du:e er:de,s hen-:de ne:s verd.:dq')
kn(34,138,'Knut:e li-:q ten,:e du:e stil-:q ler:e din:e sylv-:q bug-:de ne:s kniv,:h','eg:e gjev:e,e deg:e mi:e dot-:e,e ter,:e det:e ve-:de,s ne:de,s viv.»:dq')
kn(35,138,'~:e Det:q fekk:e Knut:e li-:q ten,:e fyr:e han:q var:de kje:s redd,:h','og:e di-:e,e fyr:e han:e kom:e,e u-:e ti:e kong-:de,s e-:de leg:s ætt.:dq')
s=song('roland-og-magnus-kongjen',[0,6.5,11,17,21.5,42],[4])
verse(s,1,157)
def ro(n,p,*lines):verse(s,n,p,*lines,'=')
ro(2,157,'Dei:e vun-:q de:e opp:q sitt:e sil-:q kje:e segl:q','så:e hågt:q i:e sig-:q le:e rå,:q','så:e sig-:q ler:e dei:q åt:e hei’:q ings:e lon-:e do:e','i:e vir-:q ke:e vi-:e ku-:e ne:e två.:dq')
ro(3,157,'~:e Å-:q ri:e ne:q og:e an-:q ka:e ret:q ~:e','to-:e ke:e i:e kvi-:q te:e sand::dq','det:q var:e Ro-:q land,:e kon-:q ungs:e fren-:q den,:e','tro:q den:e fys-:e ste:e på:e land.:dq')
ro(4,158,'~:e Det:q var:e blå-:q manns:e he-:dq ri,:q ~:e','fjøll:q og:e da-:q lar:e fyl-:q te::e','«Det:q er:e kap-:e par:e or:e krist-:q ne:e lon-:q do,:e','skin’:e e:e som:e hjel-:q men:e gyl-:q te!»:e')
ro(5,158,'~:e Det:q var:e blå-:q manns:e kon-:dq gjen,:q','toss:e ha-:q va:e livt:q så:e len-:e gje::e','«Dei:e he-:q ve:e hard-:q fang:e krist-:q en:e manns:q','som:e skat-:e ten:e kons:e he-:q ve:e feng-:q ji.:e')
ro(6,158,'~:e Kun-:q ne:e me:q kje:e skat-:q ten:e kons:q','av:e des-:q som:e le’:q e:e få,:dq','så:e skò:e me:e opp:q på:e Ron-:q se:e vol-:e len,:e','og:e slåst:q i:e da-:e ga-:e ne:e trjå!»:dq')
ro(7,158,'~:e Fram:dq sot-:q te:e blå-:q manns:e fjøl-:e di,:e','ho:e skyg-:q de:e fy-:q re:e sol;:q','då:e fæl-:e te:e seg:e al-:q le:e jam-:q ning:e a-:e ne,:e','bad:e Ro-:q land:e blå-:e se:e i:e horn.:dq')
ro(8,158,'~:e Ro-:q land:e sva-:q ra:e dei:q med:e vrei-:q de,:e','stod:q or:e mun-:q ne:e skum::dq','«Eg:q skò:e hog-:e ge:e så:e sto-:q re:e hogg:q','at:e det:q skò:e spør-:e jast:e til:e doms!»:dq')
ro(9,158,'Dei:e slo-:q gest:e ut-:q på:e Ron-:q se:e vol-:e len:e','i:e da-:e ga-:e ne:e två:q og:e trjå;:dq','hei’:e ing-:e an’:e fall:q fyr:e Ro-:q lands:e sver-:e det:e','som:e stor-:e ren:e fyr:e go-:q dom:e ljå.:dq')
ro(10,158,'Dei:e slo-:q gest:e ut-:q på:e Ron-:q se:e vol-:q len,:e','vå-:e re:e dei:e al-:q le:e vrei-:q de,:e','hei’:e ing-:e an’:e fall:q fyr:e Ro-:q lands:e sver-:e det:e','som:e snjo-:q ren:e driv:e u-:e ti:e hei-:q e.:e')
ro(11,158,'~:e Fram:dq sot-:q te:e blå-:q manns:e fjøl-:e di,:e','ho:e skyg-:q de:e fy-:q re:e sol,:dq','fæl-:e te:e seg:e al-:q le:e jam-:q ning:e a-:e ne,:e','bad:e Ro-:q land:e blå-:e se:e i:e horn.:dq')
ro(12,158,'~:e Ro-:q land:e sva-:q ra:e dei:q med:e hæ-:q de,:e','ho-:e nom:e rann:e blod:q og:e skum::dq','«Eg:q skò:e hog-:e ge:e så:e sto-:q re:e hogg,:dq','det:q skò:e spør-:e jast:e til:e doms.»:dq')
ro(13,158,'Dei:e slo-:q gest:e ut-:q på:e Ron-:q se:e vol-:q len,:e','blod:e rann:e som:e el-:q vi:e strid;:dq','hest-:e a-:e ne:e gat:e kje:e på:e jor-:q di:e sti-:e gji,:e','dei:e trød-:e de:e på:e man-:q ne:e lik.:dq')
ro(14,158,'Dei:e slo-:q gest:e ut-:q på:e Ron-:q se:e vol-:q len,:e','trøyt-:q te:e dreng-:e jir:e og:e mo-:q de::e','so-:q li:e fekk:e in-:e kje:e ski-:q ne:e bjart:q','fyr:e røyk-:e jen:e av:e man-:q ne:e blo-:q det.:e')
ro(15,158,'~:e Fram:dq sot-:q te:e blå-:q manns:e fjøl-:e di,:e','ho:e skyg-:q de:e fy-:q re:e sol,:dq','redd-:q ast:e kvòr:q ein:e jam-:q ning:e en,:q','bad:e Ro-:q land:e blå-:e se:e i:e horn.:dq')
ro(16,158,'Han:e set-:q te:e lu-:e ren:e fyr:e blod-:q ga:e mun-:q ne,:e','bles:q han:e i:q av:e har-:q de::e','ljo-:e det:e ber:e av:e i-:e vi:e hei:q og:e fjøll,:q','det:e riv-:e na:e bå’:e gjår:q og:e ja-:q rir.:e')
ro(17,158,'~:e Set-:q te’n:e lu-:e ren:e fyr:e blod-:q ga:e mun-:q ne,:e','bles:q han:e i:q med:e vrei-:e de::e','det:e skul-:q ve:e torp:q og:e gard:q,e ar:q','i:e ni-:q e:e dø-:e ger:e av:e lei-:q e.:e')
ro(18,159,'~:e Det:q var:e Ro-:q land,:e kon-:q ungs:e fren-:q den,:e','bles:e u-:e ti:e gyl-:q te:e horn::q','det:e riv-:q na:e mur:q og:e mar-:q mor:e stein:q','og:e Mag-:q nus:e kong-:q jens:e torn.:dq')
ro(19,159,'~:e Fram:q så:e rokk:q det:e lu-:q ra:e ljo-:e det,:e','det:e sokk:q i:e sli-:q re:e gjeng-:q je:e','Ro-:q land:e bles:q si’:e au-:e go:e or:e haus,:q','så:e hardt:q ’o:e hei’:e ing-:e an’:e treng-:q de.:e')
ro(20,159,'~:e Det:q var:e Mag-:q nus:e kon-:dq gjen,:q ~:e','brest’e:q han:e i:q å:e grå-:q te::e','«Hot:q tru:e fe-:q lar:e fren-:q den:e min?:q','No:e høy-:e rer:e eg:e lu-:q ren:e lå-:q te!»:e')
ro(21,159,'~:e Det:q var:e Mag-:q nus:e kon-:dq gjen,:q ~:e','skund-:q ar:e han:q si’:e ferd::dq','daud:q låg:e Ro-:q land:e kon-:q ungs:e fren-:e den:e','og:e heldt:q i:e hond:q sitt:e sverd.:dq')
ro(22,159,'~:e «Gang-:q je:e tvei:q av:e al-:q le:e ut:q','og:e tak-:e je:e med:e dikk-:q on:e ma-:q kar,:e','sjå:q om:e de:q kan:e Dver-:q ge:e dolg:q','av:e Ro-:q lands:e hon-:q di:e ta-:q ka.»:e')
ro(23,159,'~:e Att’:q e:e kjem’:q e:e dreng-:q ji:e ne,:q ~:e','sei-:q er:e dei:q i:e frå::q','«Me:e kun-:q ne:e in-:q kje:e Dver-:q ge:e dolg:q','av:e Ro-:q lands:e hon-:q di:e få.»:dq')
ro(24,159,'~:e Fram:q gjeng:e Mag-:q nus:e kon-:dq gjen:q ~:e','med:q så:e stor’:q e:e tre-:q ga::e','Ro-:q land:e ret-:q te:e sver-:q det:e frå:e seg,:e','som:e han:q vil:e kong-:e jen:e det:e gje-:q va.:e')
ro(25,159,'~:e Fram:q gjeng:e Mag-:q nus:e kon-:dq gjen:q ~:e','med:q så:e stor:q ei:e trå::dq','Ro-:q land:e ret-:q te:e sver-:q det:e frå:e seg,:e','som:e han:q vill’:e kong-:e jen:e det:e få.:dq')
ro(26,159,'~:e Heim:q kom:e Mag-:q nus:e kon-:dq gjen.:q ~:e','Set-:e test:e dei:e al-:q le:e trau-:q de:e','ski-:e pet:e var:e fullt:q med:e sylv:q og:e gull,:dq','hei’:e ing-:e an’:e dei:q var:e dau-:q de.:e')
ro(27,159,'«Kvi:e sit-:e je:e de:e her:q så:e mo-:dq de?:q ~:e','druk-:e ne:e og:e in-:q kje:e kå-:q te?:e','Ha-:q va:e de:q på:e sot-:q to:e leg-:e ji,:e','hell:e raus-:q te:e dreng-:q jir:e lå-:q test?»:e')
ro(28,159,'~:e «Du:q tar:e in-:q kje,:e dro-:e ning-:e ji:e und-:e rast:e','om:e me:e ha-:e va:e sorg-:q ji:e feng-:q ji::e','lå-:e test:e hev:e Ro-:q land,:e kon-:q ungs:e fren-:e den,:e','og:e der-:q til:e ny-:q te:e dreng-:q jir.»:e')
s=song('franarormen-og-islandsgalten',[0,6.5,10.5,15,19,27],[4])
verse(s,1,166)
def fr(n,p,*lines):verse(s,n,p,*lines,'=')
fr(2,166,'Det:e var:u,u ein:u li-:dq ten:s,s hju-:e ring:s,s gut,:dq ~:e','gjæt-:e te:s sitt:s fe:e un-:s de:s li-:s,s e:q','så:e kjem:u,u,u fri-:u,u de:u Frå-:e nar:e or-:e men,:q','han:e mu-:u ne:u i:u gra-:e set:e skri-:q de.:e')
fr(3,166,'Det:e var:u,u den:u lis-:dq le:s,s hju-:e ring:s,s gut,:dq ~:e','han:e vil-:s le:s spring-:e,s e:s un-:s da,:s ~:q ~:e','snøgg-:u a-:u re:u var:u,u den:u Frå-:e nar:e or-:e men,:q','han:e sveip-:u te’n:u opp:u un-:e de:s si:s tun-:q ge.:e')
fr(4,167,'Det:e var:u,u den:u lis-:dq le:s,s hju-:e ring:s,s gjen,:dq ~:e','ho-:e nom:s toss:s ti-:e di:s,s lang’:s,s e::q','«Hoss:e len-:u,u gje:u skò:u,u eg:u sit-:e je:e her:e,q ~:e','un-:u de:u din:u ei-:e ter:e tang-:q je?»:e')
fr(5,167,'«Så:e len-:u,u gje:u skò:dq du:s,s sit-:e je:s,s her:dq','opp-:e un-:e de:s min:s ei-:e ter:s,s tang-:s,s je,:q ~:e','til:u,u du:u sei-:u e:u meg:u kjem-:e pa:e god,:e,q','som:e tor’:u meg:u i:u stri-:e den:e stan-:q de.»:e')
fr(6,167,'«Skò:e eg:u,u så:u len-:dq gje:s,s sit-:e je:s,s her:dq','opp-:e un-:e de:s di:s ei-:e ter:s,s si-:s,s de,:q','så:e gjeng:u der:u ein:u galt:u,u i:u I-:e se:e land,:e,q','han:e tor’:u deg:u i:u stri-:e den:e bie.»:e,q')
fr(7,167,'Det:e var:u,u,u fri-:dq de:s,s Frå-:e nar:s,s or-:q men,:e ~:e','tok:e han:e til:e å:s,s skri-:s de,:s ~:q ~:e','skrei:u han:u på:u ei:u,u,u su-:e mars:e nott:e,q','dei:e fem-:u,u ten:u val-:e ske:e mi-:e lir.:q')
fr(8,167,'Det:e var:u,u,u fri-:dq de:s,s Frå-:e nar:s,s or-:q men,:e ~:e','tok:e han:e til:e å:s,s smju-:s,s ge,:q','han:e smaug:u,u i-:u gjen-:u om:u det:u myr-:e ke:e hav:e,q','dei:e fi-:u,u re:u mi-:e lir:s og:s tju-:e ge.:q')
fr(9,167,'Det:e var:u,u,u fri-:dq de:s,s Frå-:e nar:s,s or-:q men,:e','han:e kjem:e for:e I-:e se:s,s land,:s,s,q','så:e spy-:u,u ter:u han:u,u den:u lis-:e le:e gu-:e ten:q','langt:e inn:u,u på:u kvi-:e te:e sand.:dq')
fr(10,167,'Det:e var:u,u,u fri-:dq de:s,s Frå-:e nar:s,s or-:q men,:e','han:e tek’:e e:e til:e å:s,s blå-:s se.:s ~:q ~:e','Gal-:u ten:u lyf-:u,u te:u på:u hov-:e u-:s det:s sitt::e,q','«Hot:e er:u det:u som:u no:e mu-:s ne:s lå-:e te?»:q')
fr(11,167,'Og:e det:u var:u,u Is-:dq lands:s,s gal-:e,s,s ten,:dq','han:e bar:e til:s å:s tyg-:e gje:s,s mod::s,s ~:q ~:e','slost:u han:u tri:u da-:u gar:u med:u Frå-:e nar:e or-:e men,:q','så:e bek-:u kji-:u ne:u flaut:e av:e blod.:dq')
fr(12,167,'~:e Is-:u,u lands:u gal-:dq ten:s og:s Frå-:e nar:s,s or-:q men,:e ~:e','slo-:e gest:e gjord’:e dei:s med:s gus-:s te::s ~:q ~:e','log-:u an-:u de:u el-:u den:u or:u na-:e sa-:s ne:s flaug,:e,q','det:e ten-:u de:u i:u kvòr:e den:e busk-:e je.:q')
fr(13,167,'Det:e var:u,u,u Is-:dq lands:s,s gal-:e,s,s ten,:dq','han:e reis-:e te:e bus-:e ti:s,s bru-:s ne,:s ~:q ~:e','beit:u,u han:u ryg-:u gjen:u av:u Frå-:e nar:e or-:e men:q','og:e fem-:u,u ten:u si’:e bein:s i:s mun-:e ne.:q')
fr(14,167,'~:e Is-:u,u lands:u gal-:dq ten:s og:s Frå-:e nar:s,s or-:q men,:e ~:e','strid-:e de:e gjord’:e dei:s med:s stor-:s me,:s ~:q ~:e','hov-:u u-:u det:u laut:u,u av:u Is-:e lands:e gal-:e ten:q','og:e ryg-:u gjen:u av:u Frå-:e nar:e or-:e me.:q')
fr(15,167,'~:e Is-:u,u lands:u gal-:dq ten:s og:s Frå-:e nar:s,s or-:q men:e ~:e','bå-:e e:s så:s er:e dei:s,s dau-:s,s de,:q ~:e','et-:u,u ter:u li-:u ver:u den:u lis-:e le:e gut,:e,q','han:e rå-:u der:u for:u gul-:e let:s det:s rau-:e de.:q')

s=song('iddane-hermund',[0,4,8.5,12,15,20],[4])
verse(s,1,161)
def idd(n,p,*lines):verse(s,n,p,*lines,'=')
idd(2,161,'~:e Her-:e ji:s han:s e:e so:e blaut:e ein:e mann,:e','han:e to-:e ler:s kje:s fokk-:e ji:s,s blø-:e e::q','men:e so:e e:s ’kji:s Id-:s da-:s ne:e Her-:e mund,:q','han:e mei-:e er:s dei:s u-:s,s ti:e fø-:s tann.:s')
idd(3,161,'«Å:e høyr:e du:e Id-:s da-:s ne:e Her-:e mund,:q','ko:e eg:e no:e sei-:e e:s med:s deg::h','Fer:e du:s,s sos-:s si:s i:e kung-:e jens:e gard:e','so:s kjem:s kung-:e jen:s ti:s dre-:s,s pe:e deg.»:e')
idd(4,161,'~:e «Ven’:e e:s so:s e:e du,:e fa-:e i:e min,:e','og:e vel:e so:e gjeng’:e e:s du:s klædd,:dq','men:e det:e e:s,s deg:s,s ti:e stor:e mø-:s yi:s lagt,:e','at:e kver:e dag:s so:s ri’:s e:s du:e rædd.»:e')
idd(5,161,'~:e Ad-:e de:s som:s sat:e i:e kung-:e jens:e gard,:e','dei:e døm-:e de:s der:s do-:e ma-:s ne:s man-:e ge;:q','den:e seis-:e te:s,s do-:s men:s blei:e døm-:e de’e:e so,:e','at:e Her-:e mund:s sill’:s rei-:s se:s av:e lan-:s di.:s')
idd(6,161,'~:e Her-:e mund:s han:s kas-:s tar:s sitt:e sverd:e på:e bord,:e','det:e va:e no:s av:s gul-:e li:s,s span-:e grå::dq','«E:s no:s ad-:s de:s do-:s ma-:s ne:e gjeng-:e ji,:q','so:e lyt:e eg:s vel:s ut:s,s å:e van-:s dre.:s')
idd(7,161,'Men:e tru:e eg:e sil-:s le:s no:e ve-:s re:s so:e rædd:e','eg:e sil-:s le:s i:s min:s hug:e so:s,s skjel-:e ve,:q','eg:e sill:e ’kji:s tur’:s gang-:s ge:s at:e hø-:e ye:e lopt:e','å:e ta-:e le:s med:s fru-:s,s va:e Hæ-:s ge.»:s')
idd(8,162,'Dei:e fyg-:e dis:s der:s y-:s vi:s den:e hø-:s ye:s lopts:e bro:e','som:e sin-:e ni:s gav:s den-:e nem:s til:s rå-:e de,:q','dei:e lo-:e va:s kver-:s air-:s ne:s si:e æ-:e re:s og:s tro,:e','ja,:e ei’:e en:s dei:s svo-:s re:s der:e bå-:s e.:s')
idd(9,162,'~:e Det:e va:s ho:s fru-:e va:e Hæ-:e ge:q','tok:e Her-:e mund:e u-:e ti:s,s arm::h','«Gi-:e ve:s det:s Gud:e i:e him-:e me-:e rig:e','mi:e av-:e la:s ti-:s sa-:s man:s eit:e barn.»:e')
idd(10,162,'~:e Det:e va:s han:s Id-:s da-:s ne:e Her-:e mund:q','han:e skrei-:e dde:s seg:s fram:e inn-:s med:s borg-:e jir::q','«Dei:e gje-:e re:s meg:s vør-:s,s ri:e Hæ-:e ges:e ord:e','hell:e ad-:e de:s mi:s ai-:s,s re:e sorg-:s ji».:s')
idd(11,162,'~:e Det:e va:s han:s Id-:s da-:s ne:e Her-:e mund,:q','han:e skrei-:e dde:s seg:s fram:e inn-:s med:s tak-:e ji::q','«Dei:e gje-:e re:s meg:s vør-:s,s ri:e Hæ-:e ges:e ord:e','hell:e ad-:e de:s mi:s ai-:s,s re:e sak-:s ji.»:s')
idd(12,162,'~:e Her-:e ji:s han:s ligg:e i:e Sirk:e land,:q','han:e fø-:e rer:s der:s rug:e og:s,s kvei-:e ti;:q','men:e Her-:e mund:s han:s rei-:s ser:s ned:s i:s Øs-:e ter:e sjø,:e','han:e gjev:e der:s ut:s hog-:s,s gje:e hei-:s te.:s')
idd(13,162,'~:e Her-:e ji:s han:s ligg:e i:e Sirk:e land,:q','han:e før-:e de:e rug:e og:s,s malt,:dq','men:e Her-:e mund:s han:s ligg:s,s i:e Øs-:e ter:e sjø’n,:e','han:e tek’:e e:s det:s av:s,s han:e alt.:e')
idd(14,162,'~:e Her-:e mund:s han:s ligg:e i:e Øs-:e ter:e sjø’n,:e','han:e gjer:e der:s bå:s my-:e rer:s og:s bren-:e ner,:q','og:e det:e gjer’:s e:s han:s,s fyr:e Hæ-:e ges:e skull,:e','at:e det:e ska:s for-:s spyr-:s jast:s ti:e hei-:s mi.:s')
idd(15,162,'~:e «Der-:e fy-:s re:s drap:s eg:s og:e Her-:e ji:e bror:s min.:s','eg:e vill’:e in-:s kji:s med:e han:s,s dei-:e le,:q','eg:e rædd-:e ist:s det:s blei:s,s ein:e gei-:e te:e her-:s ri,:s','som:e da-:s ne-:s kung-:s jen:s og:s,s mang:e flei-:s ri.»:s')
idd(16,162,'«Å:e høy-:e re:s du:s det,:e gam-:s le:s hav-:e re:e kad-:s den,:s','ko:e eg:e no:e sei-:e e:s med:s deg::h','Du:e ska:s,s rei-:s se:s ned:s i:s Øs-:e ter:e sjø:e','og:e hen-:s te:s Her-:s mund:s heim-:s att’:s e:s ti:s meg.»:e')
idd(17,162,'Ho:e kas-:e ta:s so:s man-:s ge:s dei:e ram-:e me:e ru-:s ni:s','på:e hav-:e re:e kad-:e dens:s,s båt;:dq','ti:e mei-:e ri:s,s han:s,s ti:e lan-:e di:e styr-:s di,:s','ti:e mei-:e ri:s,s dreiv:s han:s u:e tå.:e')
idd(18,162,'So:e vun-:e de:s dei:s upp:e dei-:s ris:s sil-:e ke:e seil:e','so:e høyt:e i:s for-:s gyl-:e le-:s ne:s rep-:e ti.:q','Dei:e strauk:e ’kji:s,s flak:s,s av:e bunk-:e jen:e ned,:e','fyrr:e Øs-:e ter:s sjø:s tok:s,s mot:e skjep-:s ti.:s')
idd(19,162,'~:e Det:e va:s den:s gam-:e le:e hav-:e re:e kad-:s den,:s','han:e styr-:e di:s si’:s snekk-:e je:s ti:s land,:h','det:e va:s han:s Id-:s da-:s ne:e Her-:e mund:q','han:s gjekk:s rei-:e ka:s på:s kvi-:s,s te:e sand.:e')
idd(20,162,'«Å:e høy-:e re:s du:s det,:e gam-:s le:s hav-:e re:e kad-:s den,:s','ko:e eg:e no:e sei-:e e:s med:s deg::dq','koss:e stend’:e e:s der:s ti:s u-:s ti:e Sirk:e land,:q','og:s koss:s li-:e ver:s no:s fokk-:s,s ji:e der?:e')
idd(21,162,'Å:e no:e spyr’:s e:s eg:e deg:e seist:e um:e det,:e','som:e ha:e sill:e vo-:e ri:s,s fyst::dq','Koss:e li-:e ver:s,s fru-:s,s va:e Hæ-:e ge?:q','Ho:e e:e mi:s,s hø-:s yes-:s te:e trøst.»:e')
idd(22,163,'~:e «So:e li-:s ver:s fokk-:s ji:s i:e Sirk:e land,:q','som:e det:e ha:e livt:e so:s,s leng-:e ji;:q','men:e no:e hev:s han:s ung-:s,s an:e Ul-:e ji:q','hæ:e bå-:e de:s,s fes-:s ta:s og:e feng-:s ji.»:s')
idd(23,163,'~:e Det:e va:s han:s Id-:s da-:s ne:e Her-:e mund:q','han:e slo:e i-:s hop:s bå-:e e:s si:s hen-:e då::dq','«Va:e eg:s no:s bar-:s re:s i:e Sirk:e land:q','han:e sill:e ’kji:s bi-:s hal-:s le:s æ:e leng-:s ji.»:s')
idd(24,163,'~:e Det:e va:s den:s gam-:e le:e hav-:e re:e kad-:s den:s','på:e dekk-:e ji:s han:s mon-:e ne:s,s gå::dq','«Du:e vil-:e le:s vel,:s Id-:s da-:s ne:e Her-:e mund,:q','at:e du:e ha:s,s vo-:s ri:s her:e på.»:e')
idd(25,163,'So:e bar:e han:s so:s mykk-:s ji:s av:s det:s rø-:e de:e gull:e','fer:e hav-:e re:e kad-:e dens:s,s kne::dq','«No:e bed:e eg:s deg:s for:s,s den:e ø-:e ver-:s ste:s Gud:e','at:s du:s in-:e kji:s vi:s søkk-:s je:s meg:e ned.»:e')
idd(26,163,'So:e vun-:e de:s dei:s upp:e dei-:s ris:s sil-:e ke:e seil:e','so:e høyt:e i:s for-:s gyl-:e le-:s ne:s rep-:e ti;:q','dei:e strauk:e ’kje:s,s flak:s,s av:e bunk-:e je:e ned,:e','for-:s ell:s Sirk:e land:s,s tok:s i-:s mot:e skjep-:s ti.:s')
idd(27,163,'~:e Det:e va:s den:s gam-:e le:e hav-:e re:e kad-:s den:s','han:e styr-:e di:s si:s snekk-:e je:s ti:s land,:h','det:e va:s han:s Id-:s da-:s ne:e Her-:e mund:q','sprang:e fyst:e inn:s på:s kvi-:s,s te:e sand.:e')
idd(28,163,'~:e «Høy-:e re:s du:s det,:e gam-:s le:s hav-:e re:e kad-:s den,:s','der-:s som:s du:e no:e av:e meg:s,s sei-:e i,:dq','vør-:e ri:s,s dau-:s i:s so:e ska:e du:e bi-:s e:s','hell:e no-:e kon:s,s hund:s u-:s ti:e hei-:s e.»:s')
idd(29,163,'~:e Det:e va:s han:s Id-:s da-:s ne:e Her-:e mund:q','han:e va:e so:e fudd:e av:s,s læ-:e ti,:q','han:e gjekk:e seg:s,s upp:s,s i:e hø-:e ye:e lopt:e','og:e gjor-:e de:s seg:s skjær-:s,s møy:e klæ-:s i.:s')
idd(30,163,'~:e Då:e det:e lei:e mot:e af-:e te:e nen,:e','at:e fokk-:e ji:e gjekk:e i:s,s flok-:e ka,:dq','det:e va:s han:s Id-:s da-:s ne:e Her-:e mund:q ~:e','løyn-:s di:s seg:s blant:s tre:s,s og:e stok-:s ka.:s')
idd(31,163,'~:e Då:e det:e lei:e mot:e af-:e te:e nen:e','at:e fokk-:e ji:e ten-:e te:s,s ljus,:h','det:e va:s,s den-:s,s ni:e skjær:e møy:q','kom:e das-:s ka-:s nes:s i:s bru-:s,s re:e hus.:e')
idd(32,163,'~:e Det:e va:s ho:s fru-:e ga:e Hæ-:e ge:q','ho:e sat:e med:e syl-:e var:s,s kam-:e ma::q','«De:e skjenk-:e je:s no:s den-:s,s ni:e skjær:e møy,:q','som:s e:s ko-:e mi:s av:s fre-:s min-:s de:e lan-:s di.»:s')
idd(33,163,'~:e Det:e va:s no:s den-:e ni:e skjær:e møy,:q','ho:e drakk:e der-:s av:s no-:e ko:s,s drykk-:e ji;:q','ein:e stor’:e e:s,s gull-:s ring:s ho:e slep-:s te:s ti:e bunns:e','og:e fem-:e ten:s,s mar-:s,s ke:e stykk-:s ji.:s')
idd(34,163,'~:e Det:e va:s no:s den-:e ni:e skjær:e møy,:q','ho:e gjor-:e de:s på:s ti-:e li:s ein:s sveiv;:h','bru-:e re:s ho:s had-:s de:s vel:e vo-:e ri:e nær,:e','ja,:e um:e det:s ha:s vo-:s,s ri:e mei.:e')
idd(35,163,'~:e Det:e va:s ho:s Ka-:e ri,:e kung-:e jens:e sys-:s ter:s','ho:e sat:e inn-:s med:s bru-:e re:s,s sæ-:e ti::q','«Det:e va:e ei:s for-:s un-:s der-:s leg:e skær:e møy,:q','som:e bru-:e kar:s,s Her-:s,s munds:e læ-:s ti.»:s')
# «Gud» i v9 har éin åttandedel der førsteverset har ein liten sløyfe
# D4–E4. Vi held den første tonen; dette tonevalet er synleg til ettersyn.
next(v for v in s['verses'] if v['number']==9).update(pitches={'19/2':'D4'},pitch_review='Trykt åttandedel på Gud: første tonen D4 er halden i staden for D4–E4-sløyfa i førsteverset.')
idd(36,164,'~:e Det:e va:s no:s den-:e ni:e skjær:e møy,:q','ho:e ta-:e la:s det:s ord:e fer:s,s san-:e de::dq','«Det:e va:s,s in-:s gje:s av:e kung-:e jens:e bonn,:e','som:e hai:e,s,s tun-:s ga:s so:e lang’:s e.»:s')
idd(37,164,'So:e drakk:e dei:e der:e den:e hei-:e le:e kveld,:e','og:e det:e blei:s no:s hos-:e te:s,s leng-:e ji,:dq','det:e va:s no:s den-:s,s ni:e skjær:e møy:q','ho:e sil-:s le:s ly-:s se:s bru-:s re:s ti:e seng-:s je.:s')
idd(38,164,'~:e Det:e va:s ho:s fru-:e va:e Hæ-:e ge:q ~:e','set-:s te:s seg:s på:s seng-:e je:s,s stokk,:h','det:e va:s han:s ung-:s,s an:e Ul-:e ji:q','han:e trek-:e te:s,s sjav:s av:s æ:e sokk.:e')
idd(39,164,'~:e Det:e va:s ho:s fru-:e va:e Hæ-:e ge:q','ho:e la-:s e:s seg:s i:s seng-:e je:s,s ned;:h','det:e va:s han:s ung-:s,s an:e Ul-:e ji:q','og:e han:e sprang:s,s veg-:s,s gjen:e ti.:e')
idd(40,164,'~:e Det:e va:s han:s ung-:e an:e Ul-:e ji:q','han:e ta-:e la:s det:s ord:e for:s,s sant::h','«No:e søv:s eg:s godt:s,s i:e Hæ-:e ges:e fang,:e','si’:e Her-:e mund:s e:s reist:s,s av:e land.»:e')
idd(41,164,'~:e Det:e va:s ho:s fru-:e va:e Hæ-:e ge:q','sitt:e gu-:e le:e hår:e ho:s,s rak-:e na::q','«Du:e ska:e in-:s kji:s ro-:s se:s av:e fang-:e e:e la-:s gji:s','for:e ell:e du:s i:s mor-:s,s go:e vak-:s nar.»:s')
idd(42,164,'~:e Det:e va:s ho:s fru-:e va:e Hæ-:e ge:q','ho:e sat:q i:e bru-:e re:s,s seng::h','«Her-:e mund:s e:s in-:s ne:s i:e bru-:e re:e hus,:e','no:e vi’:s eg:s in-:s kji:s dy-:s le:s han:e leng.»:e')
idd(43,164,'~:e Upp:e sprang:s han:s ung-:e an:e Ul-:e ji:q','han:e hogg-:e ji:s bå:s titt:e og:s,s trått,:dq','men:e stid-:s de:s sto:s han:s Id-:s da-:s ne:e Her-:e mund,:q','med:s han:s spret-:e te:s si:s bryn-:s,s je:e på.:e')
idd(44,164,'~:e Her-:e mund:s ut-:s drog:e sitt:e go-:e de:e sverd:e','som:e det:e va:e bun-:e de:s i:s gav-:e li,:q','so:e hogg-:s ji:s han:s på:s ung-:s,s an:e Ul-:e ji,:q','og:e kløyv-:e de:s han:s ned:s i:s hans:e nav-:s li.:s')
idd(45,164,'Dei:e ru-:e ta:e ut:e av:e stei-:e sto-:e ga:e ~:e','kjem-:e punn’:e ti:e ell:s,s tolv,:dq','men:e då:e dei:s,s rokk:s,s at:e bru-:e re:e hus:e','då:e la’:s i:s han:s dei:s ad-:s de:s på:e gov.:e')
idd(46,164,'~:e Ut:e sprang:s ho:s Ka-:e ri,:e kung-:e jens:e sys-:s ter,:s','ho:e gret:e og:e gav:e seg:s,s id-:e di::q','«No:e stend’:e e:s der:s ti:s,s i:e bru-:e re:e hus!:e','No:s renn:s blo-:e i:s der:s y-:s,s vi:e svid-:s dann’!»:s')
idd(47,164,'Å:e det:e va:s han:s Sirk:e lands:e kung-:e ji:q','han:e ta-:e la:s det:s ord:e fer:s,s seg::h','«No:e lyt:s eg:s gang-:s ge:s at:e bru-:e re:e hus:e','å:e tig-:e ge:s der:s li-:s vi:s i:e meg.:e')
idd(48,164,'Å:e høyr:e du:s det,:s Id-:s da-:s ne:e Her-:e mund,:q','eg:e be,:e du:s vi:s stid-:e de:s ditt:s sverd.:dq','Be:e halt:e du:s,s fru-:s,s va:e Hæ-:e ge,:q','du:e e:e hæ:s,s full-:s,s vel:e verd.»:e')
idd(49,164,'~:e Det:e va:s han:s Id-:s da-:s ne:e Her-:e mund:q','han:e sto:e me:e blo-:s digt:s sverd:s i:s hen-:e di::q','«Å:e takk:e ha:s du:s Sirk:s,s lands:e kung-:e ji,:q','men:s no:s ha:e eg:s æ:s li-:s ke-:s vel:e feng-:s ji.»:s')
# Variantane har same verseskandering, men eiga lengd på dei faste omkveda.
from copy import deepcopy
for original_id,new_id,boundaries,route in [
    ('haugebonden','haugebonden-stordans',[0,8,16,24,32.5,36,40.25,48],'stordans'),
    ('knut-liten-og-sylvelin-i','knut-liten-og-sylvelin-ii',[0,8.5,12,20,30],'dansemate-ii'),
]:
    original=next(item for item in songs if item['id']==original_id)
    variant=deepcopy(original)
    variant.update(id=new_id,track_id=new_id,boundaries=boundaries,route=route)
    songs.append(variant)



# Side 145 har to halvnotar på drøy-re i v20. Den andre er eitt
# slag lengre enn den tilsvarande firedelen i førsteverset.
bendik=next(item for item in songs if item['id']=='bendik-og-arolilja')
next(v for v in bendik['verses'] if v['number']==20)['extensions']=[dict(at=31,extra=1,reason='Trykt halvnote på re i drøyre, side 145.')]
# Side 164, v42: sat er ein firedel i staden for åttandedelen på
# ha'- i førsteverset. Det er ei avlesen lenging på eit halvt slag;
# neste i held B4, og brure følgjer A4–G4–F#4 før kadensen.
hermund=next(item for item in songs if item['id']=='iddane-hermund')
verse42=next(v for v in hermund['verses'] if v['number']==42)
verse42['extensions']=[dict(at=4.5,extra=.5,reason='Trykt firedel på sat, side 164; førsteverset har åttandedel på same A4.')]

# Herekall: det svarte teiknet i takt 9 er avklart som feiltrykk av brukaren.
s=song('herekall-lever-fredlaus',[0,8,16.5,23.5,30.5,40],[4])
verse(s,1,128)
def he(n,p,*lines):verse(s,n,p,*lines,'=')
he(2,128,'~:e Kong-:dq gjen:e sit’:q e:e i:e bu-:dq,e ret,:dq','han:e veit:q seg:e,e in-:q gjen:e,e vå-:q de::q ~:h','He-:q re:e kall:e ri’:q e:e på:e sko-:q gjen:e,e ut,:q','han:q mun-:q de:e hass:e liv:q for:e,e rå-:q de.:q')
he(3,128,'~:e Det:dq var:e år-:q le:e om:e mor-:dq,e gon,:dq ~:e','kong-:q jen:e sto:e opp:q av:e,e seng-:q je,:q ~:q','den:q ei-:q ne:e,e sko-:q en:e,e fekk:q han:e på:e fot,:q','den:q a-:q re:e,e treiv:q han:e i:e hen-:q de.:q')
he(4,128,'Den:e ei-:dq ne:e sko-:q en:e,e fekk:q han:e på:e fot,:dq','den:e a-:q re:e,e treiv:q han:e i:e hen-:q de;:q ~:q','så:q snar’:q e:e,e var:q han:e på:e sko-:q gjen:e,e ut,:q','fyr:q He-:q re:e kall:e måt-:q te:e han:e ren-:q ne.:q')
he(5,128,'~:e Kong-:dq jen:e ta-:q lar:e til:e si-:q ne:e,e dreng-:q jir,:e','han:e ta-:q lar:e til:e svei-:q nar:e,e små::h ~:q','«De:q set’:q e:e han:e ung-:q e:e,e He-:q re:e,e kall:q','alt:q u-:q ti:e det:e tår-:q net:e,e blå!»:h')
he(6,128,'~:e Det:dq var:e ung-:q e:e,e He-:q re:e,e kall,:dq','han:e skreiv:q dei:e,e løyn-:q de:e brev:e man-:q ge,:q ~:q','han:q sen-:q de:e dei:e til:q sin:e,e yng-:q ste:e,e bro’:q er::e','«De:e bed:q at:e han:e løy-:q ser:e meg:e fang-:q je».:q')
he(7,128,'~:e Det:dq var:e He-:q re:e kalls:e bro’:dq,e er,:dq','han:e sam-:q lar:e sitt:e gull:q i:e,e skrin,:h ~:q','så:q gjekk:q han:e,e seg:q den:e,e lang-:q e:e,e veg,:q','han:q by’:q e:e fyr:e bro’:q e-:e ren:e sin.:h')
he(8,128,'~:e «Gakk:q heim:e att,:e He-:q re:e kalls:e bro’:dq,e er!:dq','Det:e mål:q skò:e du:e al-:q li:e,e nå::h ~:q','du:q le-:q ver:e,e al-:q li:e,e dag-:q jen:e så:e god:q','at:q He-:q re:e kall:e li-:q vet:e skò:e få.»:h')
he(9,129,'~:e Det:dq var:e ung-:q e:e,e He-:q re:e,e kall,:dq','han:e skreiv:q dei:e,e løyn-:q de:e brev:e man-:q ge;:q ~:q','han:q sen-:q de:e dei:e til:q si:e,e kjæ-:q re:e,e mo’:q er::e','«De:e bed:q at:e ho:e løy-:q ser:e meg:e fang-:q je!»:q')
he(10,129,'~:e Det:dq var:e He-:q re:e kalls:e mo’:dq,e er,:dq','ho:e sam-:q lar:e sitt:e gull:q i:e,e skrin,:h ~:q','så:q reis-:q te:e,e ho:q den:e,e lang-:q e:e,e veg,:q','ho:q by’:q e:e fyr:e son-:q en:e,e sin.:h')
he(11,129,'~:e «Gakk:q heim:e att,:e He-:q re:e kalls:e mo’:dq,e er!:dq','Det:e mål:q skò:e du:e al-:q li:e,e nå::h ~:q','du:q le-:q ver:e,e al-:q li:e,e dag-:q jen:e så:e god:q','at:q He-:q re:e kall:e li-:q vet:e skò:e få.»:h')
he(12,129,'~:e Det:dq var:e ung-:q e:e,e He-:q re:e,e kall,:dq','han:e skreiv:q dei:e,e løyn-:q de:e brev:e man-:q ge;:q ~:q','han:q sen-:q de:e dei:e til:q fru:e,e Ing-:q je:e,e bjørg::q','«De:q bed:q at:e ho:e løy-:q ser:e meg:e fang-:q je!»:q')
he(13,129,'~:e Det:dq var:e fru-:q va:e,e Ing-:q je:e,e bjørg,:dq','ho:e sam-:q la:e sitt:e gull:q i:e,e skrin,:h ~:q','og:q så:q drog:e,e ho:q den:e,e lang-:q e:e,e veg,:q','ho:q by’:q e:e fyr:e fest-:q ar:e mann:e sin.:h')
he(14,129,'~:e «Høyr:dq du:e dans-:q ke:e,e ko-:q nun:e,e gjen,:dq ~:e','hot:q eg:e,e sei-:q e:e,e de::h ~:q','eg:q by’:q e:e,e fyr:q min:e,e fest-:q ar:e,e mann:q','bå’:q gull:q og:e,e lig-:q gjan:e de:e fe.»:h')
he(15,129,'~:e «Gakk:q heim:e att:e fru-:q va:e,e Ing-:q je:e,e bjørg!:dq','Den:e bøn:q kan:e du:e al-:q li:e,e få::h ~:q','du:q løy-:q ser:e,e al-:q li:e din:e fest-:q ar:e,e mann:q','her:q ut-:q or:e det:e tår-:q net:e,e blå.»:h')
he(16,129,'Eg:e by’:q e:e fyr:e ho-:q nom:e så:e stort:q eit:e sylv:e staup,:dq','som:e stend’:q e:e på:e fem-:q ta:e gull:e fø-:q ter::q ~:q','det:q sviv’:q e:e,e in-:q ni:e ei:e li-:q ti:e sylv:e koks,:q','hev:q gjen-:q gji:e i:e ni-:q e:e manns:e bø-:q tar.:q')
he(17,129,'Eg:e by’:q e:e fyr:e ho-:q nom:e,e fem-:q ta:e,e fø-:q lar,:e','og:e al-:q le:e er:e a-:q pal:e,e grå,:h ~:q','og:q al-:q le:e,e he-:q ve:e gull:e beis-:q let:e i:e munn:q','og:q al-:q le:e gull:e sa-:q de-:e len:e på.:h')
he(18,129,'Eg:e by’:q e:e fyr:e ho-:q nom:e ein:e myl-:q la:e re:e dam,:dq','som:e sviv’:q e:e i:e fem-:q ta:e gull:e kven-:h nar::q ~:h','lå-:q sa:e ne:e dei:q er:e av:e rau-:q de:e,e gull,:q','og:q myl-:q lu:e ne:e løyp’:q e:e i:e jøn-:q no.»:q')
he(19,129,'~:e «Gakk:q heim:e att,:e fru-:q va:e,e Ing-:q je:e,e bjørg!:dq','Den:e bøn:q kan:e du:e al-:q li:e,e få;:h ~:q','du:q løy-:q ser:e,e in-:q kje:e din:e fest-:q ar:e,e mann:q','her:q ut-:q or:e det:e tår-:q net:e,e blå.»:h')
he(20,129,'~:e «Eg:dq hev:e bo’:e i:e fyr:e min:e fest-:q ar:e,e mann:dq','bå’:e gods:q og:e,e pe-:q nin:e gar:e man-:q ge,:q ~:q','du:q skò:q al-:e li:e le-:q va:e den:e æ-:q re:e,e dag:q','du:e blir:e bo’:q en:e,e meir:q fyr:e ein:e fang-:q je!»:q')
he(21,130,'~:e «Le-:q ver:e eg:e al-:q li:e den:e æ-:q re:e,e dag,:q','eg:e bli:e bo’:q en:e,e meir:q fyr:e ein:e fang-:q je::h ~:h','He-:q re:e,e kall:q skò:e,e mis-:q se:e sitt:e liv,:q','og:q du:q skò:e bli:e lyst:q av:e,e lan-:q de.»:q')
he(22,130,'~:e «Skò:dq no:e He-:q re:e kall:e mis-:q se:e sitt:e liv,:dq','og:e eg:q skò:e,e lys-:q ast:e av:e lan-:q de,:q ~:q','så:q let:q eg:e,e eld:q og:e,e rau-:q de:e,e log-:q jen:e','om:e kring:q alt:e,e Bei-:q ar:e land:e gang-:q e.:q')
he(23,130,'Eg:e stend’:q e:e så:e smal:q som:e ei:e lil-:dq,e je,:dq ~:e','der-:q til:e eit:e li-:q te:e,e viv,:h ~:h','men:q det:e,e skò:q me:e på:e ok-:q kon:e tvo:e sjå:q','kven:q fyr-:q re:e skò:e lå-:q te:e,e liv.»:h')
he(24,130,'~:e Det:dq var:e dans-:q ke:e,e ko-:q nun:e,e gjen,:dq','han:e ta-:q lar:e til:e svei-:q nar:e,e små::h ~:q','«De:q løy-:q ser:e han:e ung-:q e:e,e He-:q re:e,e kall:q','alt:q ut-:q or:e det:e tår-:q net:e,e blå.»:h')
blocked_songs=[]

# Trykte halvnotar i v18 (kven-) og v21 (je) lengjer den tilsvarande firedelen.
for number,at,word in [(18,12.5,"kven-"),(21,13.5,"je")]:
    next(v for v in s["verses"] if v["number"]==number)["extensions"]=[dict(at=at,extra=1,reason=f"Trykt halvnote på {word}, side {129 if number==18 else 130}.")]

# Dei siste songane er lagra som redigerbare data. Tonevariantar kan dele
# versetekst, men får kvar si avspelingsklokke og meloditilpassing.
from copy import deepcopy
import json
from pathlib import Path
_data_root=Path(__file__).parent
for _song in json.loads((_data_root/'skandering-nye-songdansar.json').read_text()):
    if _parent:=_song.pop('verses_from',None):
        _song['verses']=deepcopy(next(s for s in songs if s['id']==_parent)['verses'])
    songs.append(_song)
for _id,_verses in json.loads((_data_root/'skandering-meloditilpassingar.json').read_text()).items():
    _song=next(s for s in songs if s['id']==_id)
    for _verse in _verses:
        next(v for v in _song['verses'] if v['number']==_verse['number']).update(_verse)
