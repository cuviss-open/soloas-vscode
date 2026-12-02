import os
import json
import sys
import pathlib
import subprocess
import tempfile
import threading
import time
import unittest
from test_fork import ForkLSP, ROOT, debug_server, finish_types

class ScriptRootsLSP(ForkLSP):
    @classmethod
    def setUpClass(cls):
        base = ROOT / 'multiroot'
        workspace = json.loads((base / 'project.code-workspace').read_text())
        cls.roots = [base / folder['path'] for folder in workspace['folders']]
        cls.p = subprocess.Popen(['node', str(ROOT.parent / 'language-server/dist/server.js'), '--stdio'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        cls.seq = 0
        cls.diagnostics = {}
        threading.Thread(target=debug_server, daemon=True).start()
        folders = [{'uri': root.as_uri(), 'name': item['name']} for root, item in zip(cls.roots, workspace['folders'])]
        cls.request('initialize', {'processId': os.getpid(), 'rootUri': base.as_uri(), 'rootPath': str(base), 'capabilities': {}, 'workspaceFolders': folders})
        cls.notify('initialized', {})
        finish_types.set()
        time.sleep(3)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()

    def test_roots(self):
        names = ['Game', 'Plugin', 'GFP', 'Mod']
        for i, name in enumerate(names):
            other = names[(i + 1) % len(names)]
            uri = (self.roots[i] / (name + '.as')).as_uri()
            target = (self.roots[(i + 1) % len(names)] / (other + '.as')).as_uri()
            text = f'class U{name}Thing : UObject {{ int {name}Value; U{other}Thing Other; void Test() {{ Other.{other}Value = 1; }} }}\ninterface UWrong {{}}\n'
            self.notify('textDocument/didOpen', {'textDocument': {'uri': uri, 'languageId': 'soloas-angelscript', 'version': 1, 'text': text}})
            self.request('textDocument/documentSymbol', {'textDocument': {'uri': uri}})
            pos = text.index('Other.') + len('Other.')
            completions = self.request('textDocument/completion', {'textDocument': {'uri': uri}, 'position': {'line': 0, 'character': pos}})
            self.assertIn(other + 'Value', [x['label'] for x in completions])
            definition = self.request('textDocument/definition', {'textDocument': {'uri': uri}, 'position': {'line': 0, 'character': pos + 2}})
            self.assertIn(target, str(definition))
            self.assertIn(uri, self.diagnostics)
            self.assertTrue(any('IWrong' in item['message'] for item in self.diagnostics[uri]), self.diagnostics[uri])

if __name__ == '__main__':
    suite = unittest.TestSuite([ScriptRootsLSP('test_roots')])
    sys.exit(not unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful())
