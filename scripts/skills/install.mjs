import {resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {installReviewAlias} from './install-alias.mjs';
const {values}=parseArgs({options:{target:{type:'string'},help:{type:'boolean'}}});
if(values.help){console.log('pnpm run skill:install --target /absolute/path/to/skills\nInstalls the ui-review MCP shortcut into the explicit skills directory. Existing destinations are never overwritten.');process.exit(0);}
if(!values.target){console.error('--target is required. Choose a Codex or Claude skills directory explicitly.');process.exit(1);}
const destination=await installReviewAlias(resolve(values.target));
console.log(`Installed: ${destination}\nRestart or reload your agent to discover the skill. MCP configuration is separate and was not changed.`);
