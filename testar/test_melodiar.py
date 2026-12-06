import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('bygg_melodiar', ROOT/'verktoy/bygg_melodiar.py')
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class Melodies(unittest.TestCase):
    def test_every_melody_has_syllables_on_notes_and_dvergemoy_counts_song_beats(self):
        import xml.etree.ElementTree as ET
        source = json.loads((ROOT/'notar/songdansar.json').read_text())
        for track in source['tracks']:
            self.assertEqual(len(track['lyrics']), len(track['measures']), track['id'])
            score = ET.fromstring(builder.musicxml(track))
            self.assertGreater(len(score.findall('.//lyric/text')), 15, track['id'])
            for words, notes in zip(track['lyrics'], track['measures']):
                self.assertEqual(len(words), len(notes), track['id'])
                self.assertTrue(all(word is None or pitch is not None for word, (pitch, _) in zip(words, notes)), track['id'])
            for tie in track.get('ties', []):
                measure, note = tie['to']
                self.assertIsNone(track['lyrics'][measure][note], track['id'])
        dverg = next(t for t in source['tracks'] if t['id'] == 'dvergemoy')
        self.assertEqual(dverg['beat_unit'], 3)
        self.assertAlmostEqual(builder.timeline(dverg)['duration'] * 60 / (dverg['tempo'] * dverg['beat_unit']), 24)
        self.assertEqual(ET.fromstring(builder.musicxml(dverg)).find('.//sound').get('tempo'), '300')

    def test_fixed_key_signatures_follow_the_book_without_changing_notes(self):
        import copy
        import xml.etree.ElementTree as ET
        tracks = {t['id']:t for t in json.loads((ROOT/'notar/songdansar.json').read_text())['tracks']}
        expected = {'horpa-tone-1':-2,'horpa-tone-2':-2,'liti-kjersti':1,
                    'tre-sma-moyar':-1,'dvergemoy':-3,'krakevisa-i':-1,
                    'lavgrisen':2,'lerka':3,'varde':3,'ormen-lange-ii':2,
                    'villemann-og-magnill':0,'herre-per-i-rikje':0}
        for name,fifths in expected.items():
            self.assertEqual(tracks[name]['key_fifths'],fifths,name)
        for track in tracks.values():
            self.assertIs(type(track['key_fifths']),int)
            score = ET.fromstring(builder.musicxml(track))
            self.assertEqual(int(score.find('.//key/fifths').text),track['key_fifths'],track['id'])
            plain = copy.deepcopy(track)
            plain['key_fifths']=0
            other = ET.fromstring(builder.musicxml(plain))
            self.assertEqual([ET.tostring(n) for n in score.findall('.//note')],
                             [ET.tostring(n) for n in other.findall('.//note')],track['id'])

    def test_book_breaks_follow_pickups_and_unfolded_repeats(self):
        tracks = {t['id']: t for t in json.loads((ROOT/'notar/songdansar.json').read_text())['tracks']}
        self.assertEqual(builder.book_breaks(tracks['falkvord-lommannsson']), [4, 8])
        self.assertEqual(builder.book_breaks(tracks['liti-kjersti']), [6, 13])
        self.assertEqual(builder.book_breaks(tracks['bind-deg-ein-blomekrans']), [5, 10, 15])
        for track in tracks.values():
            self.assertTrue(track['book_system_starts'], track['id'])
            self.assertTrue(track['score_images'], track['id'])
            for image in track['score_images']:
                self.assertTrue((ROOT/image).is_file(), image)

    def test_first_book_expansion_keeps_source_rhythm_and_phrase_slurs(self):
        import xml.etree.ElementTree as ET
        tracks = {t['id']: t for t in json.loads((ROOT/'notar/songdansar.json').read_text())['tracks']}
        # Lengths read from the printed bars, including pickups and final rests.
        expected = {'jomfruva-ingebjor': (1,69), 'heimo-og-nykkjen': (1,21),
                    'gudmund-og-signeliti': (0,32), 'olav-liljekrans': (-2,28),
                    'margjit-hjukse': (-2,28)}
        for name, (key, duration) in expected.items():
            self.assertEqual(tracks[name]['key_fifths'], key, name)
            self.assertEqual(builder.timeline(tracks[name])['duration'], duration, name)
        jom = tracks['jomfruva-ingebjor']
        xml = ET.fromstring(builder.musicxml(jom))
        self.assertEqual(len(xml.findall('.//slur')),4)
        self.assertEqual(len(xml.findall('.//tied')),4)
        self.assertEqual(tracks['olav-liljekrans']['measures'][-1], [['D4',2],['D4',1],[None,.5]])
        for name in ['olav-liljekrans','margjit-hjukse']:
            xml = ET.fromstring(builder.musicxml(tracks[name]))
            self.assertIn('noko seinare', [n.text for n in xml.findall('.//words')])
            self.assertEqual(len(xml.findall('.//sound')),1,'No invented metronome change')

    def test_ties_hold_a_note_across_a_bar_and_triplets_keep_time(self):
        track = dict(id='test', tempo=80, beat_unit=1, measures=[
            [['C4', 1/3], ['D4', 2/3], ['E4', 1]], [['E4', 2], [None, 1]]],
            ties=[{'from':[0,2], 'to':[1,0]}])
        data = builder.timeline(track)
        self.assertEqual(data['duration'], 5)
        self.assertEqual(len(data['events']), 4)
        self.assertEqual(data['events'][2], dict(start=1, duration=3, midi=64, measure=1))
        self.assertEqual(data['events'][-1]['midi'], None)

    def test_repeats_keep_the_written_order(self):
        track = dict(id='test', tempo=80, beat_unit=1,
                     measures=[[['C4', 1]], [['D4', 1]]], play_order=[0,0,1,1])
        self.assertEqual([n['midi'] for n in builder.timeline(track)['events']], [60,60,62,62])

    def test_repeat_signs_match_the_existing_performance(self):
        import xml.etree.ElementTree as ET
        source = json.loads((ROOT/'notar/songdansar.json').read_text())
        track = next(t for t in source['tracks'] if t['id']=='bind-deg-ein-blomekrans')
        score = ET.fromstring(builder.musicxml(track))
        self.assertEqual(len(score.findall('.//measure')), 16)
        self.assertEqual(len(score.findall('.//repeat')), 4)
        self.assertEqual(builder.timeline(track)['duration'], 96)
        track['repeat_sections'][0]['times'] = 3
        with self.assertRaises(ValueError):
            builder.musicxml(track)

    def test_invalid_tie_or_unresolved_reading_cannot_be_published(self):
        track = dict(id='test', tempo=80, beat_unit=1,
                     measures=[[['C4', 1]], [['D4', 1]]], ties=[{'from':[0,0], 'to':[1,0]}])
        with self.assertRaises(ValueError):
            builder.timeline(track)
        track['ties'] = []
        track['uncertainties'] = ['Uavklart tone']
        with self.assertRaises(ValueError):
            builder.timeline(track)

    def test_optional_pickup_precedes_lyrics_and_musicxml_matches_playback(self):
        import xml.etree.ElementTree as ET
        source = json.loads((ROOT/'notar/songdansar.json').read_text())
        for track in source['tracks']:
            data = builder.timeline(track)
            score = ET.fromstring(builder.musicxml(track))
            duration = sum(int(n.text) for n in score.findall('.//note/duration'))/192
            written_duration = sum(float(note[1]) for m in track['measures'] for note in m) if track.get('repeat_sections') or track.get('volta_repeat') else data['duration']
            self.assertAlmostEqual(duration, written_duration, places=7, msg=track['id'])
            if track.get('optional_pickup'):
                self.assertEqual(data['events'][0]['measure'], 0)
                self.assertEqual(data['measures'][0]['phrase'], 'Opptakt')
                self.assertEqual(score.find('.//measure').get('implicit'), 'yes')
        falkvord = builder.timeline(source['tracks'][0])
        self.assertEqual(falkvord['duration'], 33)
        self.assertEqual(falkvord['measures'][1]['start'], .5)
        self.assertEqual(falkvord['measures'][1]['phrase'], 'Det var Torstein')

    def test_all_requested_songs_have_valid_monophonic_playback(self):
        source = json.loads((ROOT/'notar/songdansar.json').read_text())
        self.assertEqual(len(source['songs']), 112)
        self.assertEqual(len({track['id'] for track in source['tracks']}), len(source['tracks']))
        for group in source['songs']:
            tracks = [t for t in source['tracks'] if t['table_page']==group['table_page']]
            self.assertTrue(tracks, group['title'])
            if group['id'] in ['horpa', 'ormen-lange', 'krakevisa', 'per-spelmann']:
                self.assertEqual(len(tracks), 3 if group['id']=='ormen-lange' else 2, group['title'])
            for track in tracks:
                data = builder.timeline(track)
                self.assertTrue(data['events'],track['id'])
                end = 0
                for event in data['events']:
                    self.assertGreaterEqual(event['start']+1e-8, end,track['id'])
                    end = event['start']+event['duration']
                self.assertAlmostEqual(end,data['duration'],places=7,msg=track['id'])


if __name__ == '__main__':
    unittest.main()
