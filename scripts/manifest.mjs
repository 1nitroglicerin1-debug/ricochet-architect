import { existsSync, writeFileSync } from 'node:fs'
import { manifest, assetVersion } from '../src/render/assets.js'
const root=new URL('../assets/',import.meta.url)
const files=manifest.filter(file=>existsSync(new URL(file,root)))
writeFileSync(new URL('manifest.json',root),JSON.stringify({version:assetVersion,files})+'\n')
console.log(files.length+'/'+manifest.length)
