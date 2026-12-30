# Raadka Islaamka

14 goobood oo taariikhi ah oo Muslimiinta ah, 3D ah, oo ku qoran Soomaali, English iyo العربية.

Historic places of the Muslim world in 3D: a satellite globe, a timeline, 14 detailed models, day and night light, and a spoken explanation in Somali, English and Arabic.

## Faylasha

| Fayl | Waxa uu qabto |
| --- | --- |
| `index.html`, `app.js` | Bogga iyo sida uu u shaqeeyo |
| `goobaha.js` | Xogta goobaha oo saddex luuqadood ah, qaybaha iyo waddamada |
| `qoraal.js` | Qoraalka badhamada iyo liiska codadka jira (`COD`) |
| `dhismayaal.js` | Dhismayaasha 3D iyo hareerahooda |
| `t/` | Texture-yada dhagaxa, lebenka, marmarka iyo sawirka dhulka |
| `cod/so`, `cod/en`, `cod/ar` | Codadka, tusaale `cod/so/kacbada.mp3` |

## Cod ku dar

1. Faylka MP3 geli `cod/<luuqad>/<goob>.mp3`.
2. Magaca goobta ku dar `COD` ee `qoraal.js`, tusaale `so:['kacbada']`.

Codadka hadda jira waxay ku kaydsan yihiin Cloudflare KV (raadka-islaamka-cod); waxaa laga sameeyay ElevenLabs. Haddii uusan cod jirin, boggu wuxuu isticmaalaa codka qalabka.

## Shati

Sawirka dhulka: NASA (public domain), laga soo qaatay three-globe (MIT). three.js (MIT), N8AO (CC0), caleemaha ez-tree (MIT). Texture-yada kale waxaa lagu xisaabiyay `src/samee_texture.py`.
