# Phonics sounds

One short clip per sound for *Learn with me*: `us/` in American English, and `uk/` in British English for the
British setting. `build.py` puts both sets inside the app page, so every copy has them, offline too.

| Clip | Sound | Recorded in |
|---|---|---|
| `a` `e` `i` `o` `u` | short vowels: /ă/ ant, /ĕ/ egg, /ĭ/ insect, /ŏ/ octopus, /ŭ/ up | hat, pet, hit, hot, hut |
| `a_e` `e_e` `i_e` `o_e` `u_e` | long vowels (the vowel says its name): cake, bee, bike, home, cube | bay, bee, buy, go, cue |
| `b` `c` `d` `g` `k` `p` `t` | short stop sounds, with no "uh" after them | bat, kit, dip, gap, kit, pat, tap |
| `m` `n` `l` `r` `v` `z` `sh` | held, the way a teacher says them: mmm, nnn, shhh | said held |
| `s` `f` `th` `h` `ch` | hiss and breath sounds | sat, puff, bath, hat (hut in `uk/`), chip |
| `j` `w` `y` `qu` `x` `ng` | /j/, /w/, /y/, /kw/, /ks/, /ng/ | jet, wet, yes, quit, box, sing |
| `ar` `or` `er` | bossy r, the vowel and its r as one sound: car, fork, her (also bird, purse) | are, or, her |

`tools/phonics_sounds.py` makes them (`--uk` for the British set): it records each word with an ElevenLabs stock
voice ("Rachel", American; "Alice", British) and cuts the
sound out by its shape (a voice can't say "b" on its own; it says "bee"). `ck` plays `k`, and `c` is a copy of
`k`. The vowel teams play the long vowels (`ai` and `ay` play `a_e`, `ee` and `ea` play `e_e`, `oa` and `ow`
play `o_e`, `igh` plays `i_e`), and `ir` and `ur` play `er`.

A clip that sounds wrong can be replaced by any short MP3 of the right sound with the same name: a recording of
your own voice works too. Keep it under half a second, with no silence at the ends, and run `python3 build.py`.

The clips are part of Star Garden and under its licence.
