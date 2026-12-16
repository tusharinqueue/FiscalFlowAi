// Registers Node ESM loader hooks so `node --test` can execute .jsx test files directly
import { register } from 'node:module'

register('./jsx-hooks.mjs', import.meta.url)
