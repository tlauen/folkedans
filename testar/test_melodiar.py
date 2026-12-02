import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('bygg_melodiar', ROOT/'verktoy/bygg_melodiar.py')
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class Melodies(unittest.TestCase):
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

    def test_invalid_tie_or_unresolved_reading_cannot_be_published(self):
        track = dict(id='test', tempo=80, beat_unit=1,
                     measures=[[['C4', 1]], [['D4', 1]]], ties=[{'from':[0,0], 'to':[1,0]}])
        with self.assertRaises(ValueError):
            builder.timeline(track)
        track['ties'] = []
        track['uncertainties'] = ['Uavklart tone']
        with self.assertRaises(ValueError):
            builder.timeline(track)

    def test_all_requested_songs_have_valid_monophonic_playback(self):
        source = json.loads((ROOT/'notar/songdansar.json').read_text())
        self.assertEqual(len(source['songs']), 20)
        self.assertEqual(len({track['id'] for track in source['tracks']}), len(source['tracks']))
        for group in source['songs']:
            tracks = [t for t in source['tracks'] if t['table_page']==group['table_page']]
            self.assertTrue(tracks, group['title'])
            if group['id'] in ['horpa', 'ormen-lange', 'krakevisa', 'per-spelmann']:
                self.assertEqual(len(tracks), 2, group['title'])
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
