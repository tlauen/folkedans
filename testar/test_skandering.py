import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'verktoy'))
import bygg_skandering as builder
from bygg_melodiar import timeline


class Scansion(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = json.loads((ROOT/'notar/skandering-falkvord.json').read_text())
        cls.base = json.loads((ROOT/'notar/songdansar.json').read_text())['tracks'][0]

    def test_first_verse_recovers_the_written_notes_and_correct_melismas(self):
        track, xml = builder.verse_track(self.base, self.source['verses'][0], self.source)
        self.assertEqual(track['measures'], self.base['measures'])
        self.assertEqual(track['lyrics'][0], ['Det', 'var', 'Tor-', None, 'stein'])
        self.assertEqual(track['lyrics'][4], ['det', 'var', 'Falk-', None, 'vord'])
        self.assertEqual(track['lyrics'][9], ['liv-', None, 'et', 'sitt', 'fyr', 'ei'])

    def test_all_nine_verses_keep_bar_lengths_and_common_refrain(self):
        for verse in self.source['verses']:
            track, xml = builder.verse_track(self.base, verse, self.source)
            self.assertEqual(timeline(track)['duration'], 33, verse['number'])
            self.assertEqual(track['measures'][-3:], self.base['measures'][-3:])
            for notes, template in zip(track['measures'], self.base['measures']):
                self.assertEqual(sum(n[1] for n in notes), sum(n[1] for n in template))
            for row, notes in zip(track['lyrics'], track['measures']):
                self.assertEqual(len(row), len(notes))
            if verse['number'] in (8,9):
                self.assertIn('<text>'+verse['pickup']+'</text>', xml)

    def test_karaoke_timing_covers_the_whole_song_and_printed_lines(self):
        karaoke = builder.karaoke_verses(self.base, self.source)
        self.assertEqual(karaoke['duration'], 297)
        for index, verse in enumerate(karaoke['verses']):
            self.assertEqual(verse['start'], index * 33)
            self.assertEqual(len(verse['lines']), 5)
            self.assertTrue(verse['lines'][-1]['chorus'])
            cues = [t for line in verse['lines'] for t in line['tokens'] if t['kind']!='bar']
            self.assertEqual(cues[-1]['end'], (index+1)*33)
            self.assertTrue(all(a['end']==b['start'] for a,b in zip(cues,cues[1:])))
        first = karaoke['verses'][0]
        self.assertEqual(first['lines'][1]['tokens'][0]['text'], 'han')
        tor = next(t for t in first['lines'][0]['tokens'] if t.get('text')=='Tor-')
        self.assertEqual(tor['end']-tor['start'], 1)
        self.assertEqual(tor['signs'], ['|','|'])
        self.assertEqual(karaoke['verses'][7]['lines'][0]['tokens'][0]['text'], 'Og')
        self.assertEqual(karaoke['verses'][8]['lines'][0]['tokens'][0]['text'], 'De')

    def test_symbols_split_notes_and_hold_one_pitch_with_ties(self):
        fourth, _ = builder.verse_track(self.base, self.source['verses'][3], self.source)
        self.assertEqual(fourth['measures'][6][3:5], [['Bb4',.25],['Bb4',.25]])
        third, _ = builder.verse_track(self.base, self.source['verses'][2], self.source)
        self.assertTrue(third['ties'])
        self.assertTrue(any(n['duration']==2.5 for n in timeline(third)['events']))

    def test_falkvord_book_corrections_in_verses_two_and_three(self):
        karaoke = builder.karaoke_verses(self.base, self.source)
        words = [t['text'] for t in karaoke['verses'][1]['lines'][3]['tokens'] if t['kind'] == 'syllable']
        self.assertIn('gyll-', words)
        third, _ = builder.verse_track(self.base, self.source['verses'][2], self.source)
        self.assertEqual(third['lyrics'][1][-2:], ['mo’-', 'er,'])
        self.assertEqual([n[1] for n in third['measures'][1][-2:]], [1, .5])
        self.assertTrue(all(n[0] is not None for n in third['measures'][1][-2:]))
        tokens = [t for t in karaoke['verses'][2]['lines'][0]['tokens'] if t['kind'] != 'bar']
        self.assertEqual([t['text'] for t in tokens[-2:]], ['mo’-', 'er,'])
        self.assertEqual(tokens[-1]['signs'], ['|'])
        self.assertEqual(tokens[-1]['end'] - tokens[-1]['start'], .5)

    def test_previous_feedback_versions_survive_isolated_regeneration(self):
        import copy
        import shutil
        import tempfile
        from bygg import copy_feedback_history
        with tempfile.TemporaryDirectory() as directory:
            source, stage = Path(directory)/'source', Path(directory)/'stage'
            relative = Path('redaksjon/data/skandering.json')
            previous = copy.deepcopy(json.loads((ROOT/relative).read_text())[0])
            previous['revision'] = 'scansion-' + '0'*64
            (source/relative).parent.mkdir(parents=True)
            (source/relative).write_text(json.dumps([previous]))
            (stage/'notar').mkdir(parents=True)
            (stage/'skript').mkdir()
            (stage/'stilar').mkdir()
            for name in ['songdansar', 'skandering-falkvord', 'skandering-villemann-og-magnill', 'skandering-horpa', 'skandering-utsnitt']:
                shutil.copyfile(ROOT/f'notar/{name}.json', stage/f'notar/{name}.json')
            shutil.copytree(ROOT/'melodi/skandering/kjelder', stage/'melodi/skandering/kjelder')
            shutil.copyfile(ROOT/'notar/skandering-songdansar.py',stage/'notar/skandering-songdansar.py')
            for name in ['skandering-nye-songdansar.json','skandering-meloditilpassingar.json']:
                shutil.copyfile(ROOT/'notar'/name,stage/'notar'/name)
            copy_feedback_history(source, stage)
            builder.build_public(stage)
            registry = json.loads((stage/relative).read_text())
            self.assertEqual(registry[0], previous)
            self.assertEqual(len(registry), 40)
            first = (stage/relative).read_bytes()
            builder.build_public(stage)
            self.assertEqual((stage/relative).read_bytes(), first)

    def test_ambiguous_pitch_merges_and_invalid_lengths_are_rejected(self):
        with self.assertRaisesRegex(ValueError, 'Uavklart toneval'):
            builder.scan_measure([['C4',.5],['D4',.5]], [['hei',['-']]], self.source['symbol_values'])
        with self.assertRaisesRegex(ValueError, 'fyller'):
            builder.scan_measure([['C4',1]], [['hei',['|']]], self.source['symbol_values'])
        with self.assertRaisesRegex(ValueError, 'Ukjent'):
            builder.scan_measure([['C4',1]], [['hei',['?']]], self.source['symbol_values'])


    def test_all_transcribed_verses_and_horpa_melody_changes(self):
        bases = {t['id']: t for t in json.loads((ROOT/'notar/songdansar.json').read_text())['tracks']}
        for slug, count, total in [('villemann-og-magnill',30,960),('horpa',33,810)]:
            source = json.loads((ROOT/f'notar/skandering-{slug}.json').read_text())
            song = builder.transcribe_song(source,bases)
            self.assertEqual([v['number'] for v in song['verses']],list(range(1,count+1)))
            self.assertEqual(song['duration'],total)
            self.assertEqual(sum(e['duration'] for e in song['events']),total)
            for verse in song['verses']:
                tokens = [t for line in verse['lines'] for t in line['tokens']]
                self.assertAlmostEqual(tokens[0]['start'],verse['start'])
                self.assertAlmostEqual(tokens[-1]['end'],verse['start']+verse['duration'])
                self.assertTrue(all(abs(a['end']-b['start'])<1e-7 for a,b in zip(tokens,tokens[1:])))
                if slug=='horpa':
                    tone = 2 if verse['number'] in (20,21,22,25,26,27,33) else 1
                    self.assertEqual(verse['track_id'],f'horpa-tone-{tone}')
            # Engraved references must reproduce exactly the performed first verse.
            for track_id in dict.fromkeys(v['track_id'] for v in source['verses']):
                verse = next(v for v in source['verses'] if v['track_id']==track_id)
                single = builder.transcribe_song(dict(source,verses=[verse]),bases)
                reference = builder.reference_track(bases[track_id],verse,single)
                written = timeline(reference)
                self.assertEqual(written['duration'],single['duration'])
                # A held syllable crossing a bar is tied, not struck again.
                self.assertEqual([(round(e['start'],6),round(e['duration'],6),e['midi']) for e in written['events']],
                                 [(round(e['start'],6),round(e['duration'],6),e['midi']) for e in single['events']])

    def test_horpa_sixteenths_end_before_the_triplet_group(self):
        bases = {t['id']: t for t in json.loads((ROOT/'notar/songdansar.json').read_text())['tracks']}
        source = json.loads((ROOT/'notar/skandering-horpa.json').read_text())
        song = builder.transcribe_song(source,bases)
        for number, word in [(3,'’kon'),(7,'til'),(9,'si'),(15,'nar'),(16,'nar'),(17,'nar'),(18,'til'),(19,'i'),(28,'på'),(29,'på'),(32,'og')]:
            verse = song['verses'][number-1]
            token = next(t for t in verse['lines'][0]['tokens'] if t['text']==word)
            self.assertEqual(token['signs'],['.','.'],number)
            self.assertAlmostEqual(token['end']-verse['start'],3.25)
        verse = song['verses'][22]
        raud = next(t for t in verse['lines'][0]['tokens'] if t['text']=='raud')
        self.assertEqual(raud['signs'],['|','|'])
        self.assertEqual(raud['tuplets'],[True,True])

    def test_source_images_are_present_and_unchanged(self):
        import hashlib
        images = json.loads((ROOT/'notar/skandering-bilete.json').read_text())
        self.assertEqual(len(images),16)
        for item in images:
            self.assertEqual(hashlib.sha256((ROOT/item['file']).read_bytes()).hexdigest(), item['sha256'])

    def test_phrase_and_pitch_validation_reject_bad_transcriptions(self):
        bases = {t['id']: t for t in json.loads((ROOT/'notar/songdansar.json').read_text())['tracks']}
        source = json.loads((ROOT/'notar/skandering-horpa.json').read_text())
        import copy
        broken = copy.deepcopy(source)
        broken['verses'] = [broken['verses'][0]]
        broken['verses'][0]['body'][0] = 'hei:dh,h,e'
        with self.assertRaisesRegex(ValueError,'fleire tonehøgder'):
            builder.transcribe_song(broken,bases)
        broken['verses'][0]['body'][0] = 'hei:q'
        with self.assertRaisesRegex(ValueError,'fraselengdene'):
            builder.transcribe_song(broken,bases)


if __name__ == '__main__':
    unittest.main()
