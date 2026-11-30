const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),os=require('node:os');
const {gunzipSync}=require('node:zlib');
const {nativeServerScript,recipeSourceDigest}=require('./recipes/strip-recipe-callbacks.cjs');
const root=path.resolve(__dirname,'../..'), src=path.join(root,'pack/overrides/kubejs');
const catalog=JSON.parse(gunzipSync(fs.readFileSync(path.join(__dirname,'resources/gtibd-recipes.json.gz'))));
if(catalog.legacy_source_sha256!==recipeSourceDigest(path.join(src,'server_scripts'))){
 throw Error('Legacy recipe sources changed. Rebuild the native catalog with recipes/export_catalog.py.');
}
const temp=process.argv[4] ? path.resolve(process.argv[4]) : os.tmpdir();
fs.mkdirSync(temp,{recursive:true});
const stage=fs.mkdtempSync(path.join(temp,'gtibd-build-'));
const jdk=process.env.JAVA_HOME||path.resolve(root,'../.tools/ports-toolchains/jdk17/jdk-17.0.20.1+1');
const mods=process.argv[2]||path.join(root,'.dev/toolbatch-qa/mods');
const compatibility=path.join(__dirname,'compat');
const compatibilitySources=fs.readdirSync(compatibility,{recursive:true})
 .filter(name=>name.endsWith('.java')).map(name=>path.join(compatibility,name)).sort();
const dependencies=['kubejs-forge-','rhino-forge-','ad_astra-forge-','botarium-forge-','resourcefullib-forge-','gtceu-','jei-','Jade-','pneumaticcraft-repressurized-','StorageDrawers-forge-'].map(prefix=>{const match=fs.readdirSync(mods).filter(n=>n.startsWith(prefix)&&n.endsWith('.jar'));if(match.length!==1)throw Error('Expected one '+prefix+' dependency');return path.resolve(mods,match[0])});
const pipioName=fs.readdirSync(mods).find(name=>/^PipIO-1\.20\.1-1\.1\.1\.jar$/i.test(name));
if(!pipioName)throw Error('Expected PipIO 1.1.1 for Forge 1.20.1 in '+mods);
const pipio=path.resolve(mods,pipioName);
dependencies.push(pipio);
const gtJar=dependencies.find(file=>path.basename(file).startsWith('gtceu-'));
const jarTool=path.join(jdk,'bin/jar'), nestedRoot=fs.mkdtempSync(path.join(temp,'gtibd-deps-'));
const nested=cp.execFileSync(jarTool,['tf',gtJar],{encoding:'utf8'}).split(/\r?\n/).filter(name=>/^META-INF\/jarjar\/(ldlib-forge-|Registrate-).*\.jar$/.test(name));
if(nested.length!==2)throw Error('Expected LDLib and Registrate in the pinned GregTech JAR');
cp.execFileSync(jarTool,['xf',gtJar,...nested],{cwd:nestedRoot});
dependencies.push(...nested.map(name=>path.join(nestedRoot,name)));
const graphLib='META-INF/jarjar/GraphLib3-3.0.4.jar';
cp.execFileSync(jarTool,['xf',pipio,graphLib],{cwd:nestedRoot});
dependencies.push(path.join(nestedRoot,graphLib));
const forgeLibraries=process.env.FORGE_LIBRARIES||path.join(root,'.dev/server/libraries/net/minecraftforge');
for(const library of ['forge/1.20.1-47.4.28/forge-1.20.1-47.4.28-universal.jar','eventbus/6.2.33/eventbus-6.2.33.jar']) dependencies.push(path.join(forgeLibraries,library));
// The included Ad Astra classes use the 1.20.1 Forge (SRG) names.
const clientLibraries=process.env.FORGE_CLIENT_LIBRARIES||path.join(root,'.dev/client/libraries');
const forgeClient=path.join(clientLibraries,'net/minecraftforge/forge/1.20.1-47.4.28/forge-1.20.1-47.4.28-client.jar');
const clientSrg=path.join(clientLibraries,'net/minecraft/client/1.20.1-20230612.114412/client-1.20.1-20230612.114412-srg.jar');
dependencies.push(forgeClient,clientSrg);
// Compile compatibility hooks against the reference client APIs without bundling either mod.
const graphicsApi=process.env.GREGSINGULARITY_GRAPHICS_API||mods;
for(const variants of [/^(?:embeddium|emberbium)-.+\.jar$/, /^(?:oculus|emberlens)-.+\.jar$/]){
 const match=fs.readdirSync(graphicsApi).filter(name=>variants.test(name));
 if(match.length!==1)throw Error('Expected one graphics compile dependency matching '+variants+' in '+graphicsApi);
 dependencies.push(path.resolve(graphicsApi,match[0]));
}
// Copy the Forge access transformer changes needed by the raw SRG compile classpath.
const forgeCompileAccess=fs.mkdtempSync(path.join(temp,'gs-forge-access-'));
const entityType='net/minecraft/world/level/block/entity/BlockEntityType';
const supplier=entityType+'$BlockEntitySupplier';
const menuScreens='net/minecraft/client/gui/screens/MenuScreens';
const screenFactory=menuScreens+'$ScreenConstructor';
const renderState='net/minecraft/client/renderer/RenderStateShard';
const textureState=renderState+'$EmptyTextureStateShard';
const nestedAccess=new Set([supplier,screenFactory,textureState]);
const accessClasses=[entityType,entityType+'$Builder',supplier,menuScreens,screenFactory,renderState,textureState].map(name=>name+'.class');
cp.execFileSync(jarTool,['xf',clientSrg,...accessClasses],{cwd:forgeCompileAccess});
for(const entry of accessClasses){
 const file=path.join(forgeCompileAccess,entry);
 const bytes=fs.readFileSync(file);
 const pool=[];
 let pos=10;
 for(let index=1;index<bytes.readUInt16BE(8);index++){
  const tag=bytes[pos++];
  if(tag===1){const size=bytes.readUInt16BE(pos);pos+=2;pool[index]=bytes.toString('utf8',pos,pos+size);pos+=size;}
  else if(tag===7){pool[index]=bytes.readUInt16BE(pos);pos+=2;}
  else if(tag===5||tag===6){pos+=8;index++;}
  else if(tag===3||tag===4||tag===9||tag===10||tag===11||tag===12||tag===17||tag===18)pos+=4;
  else if(tag===15)pos+=3;
  else if(tag===8||tag===16||tag===19||tag===20)pos+=2;
  else throw Error('Unexpected class constant '+tag);
 }
 const makePublic=offset=>bytes.writeUInt16BE((bytes.readUInt16BE(offset)&~6)|1,offset);
 if(nestedAccess.has(entry.slice(0,-6)))makePublic(pos);
 pos+=6;
 const interfaces=bytes.readUInt16BE(pos);
 pos+=2+interfaces*2;
 function members(cursor, methods){
  const count=bytes.readUInt16BE(cursor);cursor+=2;
  for(let index=0;index<count;index++){
   if(methods&&entry===menuScreens+'.class'&&pool[bytes.readUInt16BE(cursor+2)]==='m_96206_')makePublic(cursor);
   const attributes=bytes.readUInt16BE(cursor+6);cursor+=8;
   for(let a=0;a<attributes;a++)cursor+=6+bytes.readUInt32BE(cursor+2);
  }
  return cursor;
 }
 pos=members(members(pos,false),true);
 const attrs=bytes.readUInt16BE(pos);pos+=2;
 let exposed=false;
 for(let index=0;index<attrs;index++){
  const type=pool[bytes.readUInt16BE(pos)], size=bytes.readUInt32BE(pos+2);
  pos+=6;
  if(type==='InnerClasses'){
   const count=bytes.readUInt16BE(pos);
   for(let n=0;n<count;n++){
    const row=pos+2+n*8;
    if(nestedAccess.has(pool[pool[bytes.readUInt16BE(row)]])){makePublic(row+6);exposed=true;}
   }
  }
  pos+=size;
 }
 if(!exposed)throw Error('Missing Forge factory access metadata in '+entry);
 fs.writeFileSync(file,bytes);
}
dependencies.unshift(forgeCompileAccess);

const compileLibs=/^(?:mergetool|fmlcore|fmlloader|javafmllanguage|forgespi|modlauncher|asm|asm-tree|datafixerupper|brigadier|netty-buffer|netty-common|fastutil|guava|authlib|joml|jna|slf4j-api|jsr305|annotations|gson|logging|sponge-mixin|mixin|lwjgl|lwjgl-glfw|lwjgl-opengl)-[0-9].*\.jar$/;
for(const rel of fs.readdirSync(clientLibraries,{recursive:true})){
 if(compileLibs.test(path.basename(rel))||/^com[\\/]electronwill[\\/]night-config[\\/].*\.jar$/.test(rel)){
  dependencies.push(path.join(clientLibraries,rel));
 }
}
cp.execFileSync(process.execPath,[path.join(root,'tools/build-item-descriptions.mjs')],{stdio:'inherit'});
fs.cpSync(path.join(__dirname,'resources'),stage,{recursive:true});
const {automationRecipes}=require('./recipes/automation-recipes.cjs');
fs.writeFileSync(path.join(stage,'gs-automation-recipes.json'),JSON.stringify(automationRecipes(catalog)));
for(const dir of ['assets','data'])fs.cpSync(path.join(src,dir),path.join(stage,dir),{recursive:true});
for (const namespace of fs.readdirSync(path.join(src, 'assets'))) {
 const names = path.join(src, 'assets', namespace, 'lang');
 if (!fs.existsSync(names)) continue;
 for (const file of fs.readdirSync(names).filter(name => name.endsWith('.json'))) {
  const base = path.join(__dirname, 'resources', 'assets', namespace, 'lang', file);
  const output = path.join(stage, 'assets', namespace, 'lang', file);
  const namesFromPack = JSON.parse(fs.readFileSync(output, 'utf8'));
  const namesFromCore = fs.existsSync(base) ? JSON.parse(fs.readFileSync(base, 'utf8')) : {};
  const language = {...namesFromCore, ...namesFromPack};
  if (namespace === 'kubejs') for (const [key, name] of Object.entries(language)) {
   if (!key.startsWith('fluid.kubejs.')) continue;
   const id = key.slice('fluid.kubejs.'.length);
   language['fluid_type.kubejs.' + id] ??= name;
   language['block.kubejs.' + id] ??= name;
   const bucket = 'item.kubejs.' + id + '_bucket';
   language[bucket] ??= file === 'ru_ru.json' ? name + ' в ведре' : name + ' Bucket';
  }
  fs.writeFileSync(output, JSON.stringify(language, null, 2) + '\n');
 }
}
const scripts=path.join(stage,'gtibd_scripts');fs.mkdirSync(scripts);
for(const folder of ['startup_scripts','server_scripts','client_scripts']){
 const names=fs.readdirSync(path.join(src,folder),{recursive:true}).filter(n=>n.endsWith('.js') && !n.startsWith('betterquesting_')).map(n=>n.split(path.sep).join('/')).sort();
 const embedded=[];
 for(const name of names){
  const source=path.join(src,folder,name);
  const content=folder==='server_scripts' ? nativeServerScript(name,fs.readFileSync(source,'utf8')) : fs.readFileSync(source);
  if(content===null)continue;
  const target=path.join(scripts,folder,name);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,content);
  embedded.push(name);
 }
 fs.writeFileSync(path.join(scripts,folder+'.txt'),embedded.join('\n')+'\n');
}
const identity=path.join(scripts,'startup_scripts/pack_identity.js');fs.writeFileSync(identity,fs.readFileSync(identity,'utf8').replaceAll('GTIBD Addon','GTIBD Core'));
const javacPath=file=>path.relative(root,file).split(path.sep).join('/');
const javacArgs=['-proc:none','--release','17','-encoding','UTF-8',
 '-classpath',dependencies.map(javacPath).join(path.delimiter),'-d',javacPath(stage),
 ...[path.join(__dirname,'AddonScripts.java'),path.join(__dirname,'NativeRecipeCatalog.java'),path.join(__dirname,'LogisticsContent.java'),path.join(__dirname,'DecoratedPotSideRecipe.java'),path.join(__dirname,'ToolCraftingRecipes.java'),path.join(__dirname,'ClientFog.java'),path.join(__dirname,'LoadingOverlayLayout.java'),path.join(__dirname,'CreativeTabOrder.java'),path.join(__dirname,'FactoryToken.java'),path.join(__dirname,'FieldworkSpace.java'),path.join(__dirname,'FieldworkSpaceClient.java'),path.join(__dirname,'Spaceport.java'),path.join(__dirname,'SpaceportClient.java'),path.join(__dirname,'BootPrints.java'),path.join(__dirname,'CampfireFuel.java'),path.join(__dirname,'CampfireJade.java'),path.join(__dirname,'SickleWork.java'),path.join(__dirname,'MiningHammers.java'),path.join(__dirname,'RawCoalLoot.java'),path.join(__dirname,'ExpeditionCatalog.java'),path.join(__dirname,'ExpeditionConditions.java'),path.join(__dirname,'SpaceportFittings.java'),path.join(__dirname,'RocketCarry.java'),path.join(__dirname,'RocketExhaust.java'),path.join(__dirname,'RocketGearGeometry.java'),path.join(__dirname,'TierOneLaunch.java'),path.join(__dirname,'TierOneLanding.java'),path.join(__dirname,'ThermalSuit.java'),path.join(__dirname,'ThermalSuitClient.java'),path.join(__dirname,'TierOneClient.java'),path.join(__dirname,'SolarNavigationScreen.java'),path.join(__dirname,'FlightNavigation.java'),path.join(__dirname,'RecipeBrowser.java'),path.join(__dirname,'StationFreight.java'),path.join(__dirname,'GeneratedWorkstations.java'),path.join(__dirname,'FieldBloomery.java'),path.join(__dirname,'BloomeryPartState.java'),path.join(__dirname,'RegistryMigration.java'),path.join(__dirname,'RocketFuel.java'),path.join(__dirname,'JeiRecipeAmounts.java'),path.join(__dirname,'JeiAdAstraFluids.java'),path.join(__dirname,'SpaceEquipment.java'),path.join(__dirname,'SpaceEquipmentMenu.java'),path.join(__dirname,'SpaceEquipmentClient.java'),path.join(__dirname,'AstraEnergy.java'),path.join(__dirname,'AstraIndustrial.java'),...compatibilitySources].map(javacPath)];
const javacArgFile=path.join(temp,path.basename(stage)+'-javac.args');
fs.writeFileSync(javacArgFile,javacArgs.map(arg=>JSON.stringify(arg)).join('\n')+'\n','utf8');
cp.execFileSync(path.join(jdk,'bin/javac'),['-J-Dfile.encoding=UTF-8','@'+javacArgFile],{cwd:root,stdio:'inherit'});
const metadata=path.join(stage,'META-INF/mods.toml');
const previousVersion=fs.readFileSync(metadata,'utf8');
const version=process.argv[3]||previousVersion.match(/^version="([^"]+)"/m)[1];
if(!/^[a-zA-Z0-9][a-zA-Z0-9.\-]+$/.test(version))throw Error('Invalid Core version');
if(process.argv[3])fs.writeFileSync(metadata,previousVersion.replace(/^version="[^"]+"/m,'version="'+version+'"'));
const output=process.env.GREGSINGULARITY_CORE_OUTPUT ?? path.join(root,'dist','GregSingularity-Core-'+version);fs.mkdirSync(output,{recursive:true});
// The committed sprites are the finished art. Keep the same resource bytes in the dev profile and the shipped JAR.
const icons=path.join(stage,'assets/kubejs/textures/item');
for(const name of fs.readdirSync(icons).filter(name=>name.endsWith('.png'))){
 const png=fs.readFileSync(path.join(icons,name));
 // Animated sprites are 16-wide vertical strips of 16x16 frames with a matching .png.mcmeta.
 const height=png.readUInt32BE(20),animated=height>16&&height%16===0&&fs.existsSync(path.join(icons,name+'.mcmeta'));
 if(!png.subarray(1,4).equals(Buffer.from('PNG'))||png.readUInt32BE(16)!==16||(height!==16&&!animated))throw Error('Invalid 16x16 item sprite: '+name);
}
const archive=path.join(output,'GregSingularity-Core-'+version+'.jar');
const partial=archive+'.partial';
cp.execFileSync(jarTool,['cfm',partial,path.join(__dirname,'core-manifest.mf'),'-C',stage,'.'],{stdio:'inherit'});
fs.renameSync(partial,archive);
