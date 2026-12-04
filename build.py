import pathlib
js=pathlib.Path('build/app.js').read_text()
shell=pathlib.Path('shell.html').read_text()
pathlib.Path('index.html').write_text(shell.replace('/*APP*/', '{\n'+js+'\n}'))
pathlib.Path('build/test.html').write_text(shell.replace('/*APP*/', js))  # unwrapped build for the test harness
print('built index.html')
