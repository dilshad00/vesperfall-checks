# Looks for names that are used but never defined or imported. esbuild does not report them.
L=/e/ClaudeData/work/vesper-lint; rm -rf $L/src; mkdir -p $L/src; cp "$(dirname "$0")"/../*.js $L/src/ && cd $L && ./node_modules/.bin/eslint src && echo "scan clean"
