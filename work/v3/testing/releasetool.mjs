// The release check as a single tool on GitHub: it needs both pages, so they are built first.
import {execSync} from 'node:child_process'
execSync('node build.mjs&&node build.mjs --test',{stdio:'inherit'});await import('./release.mjs')
