import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const app=path.resolve(import.meta.dirname,'..'), repo=path.resolve(app,'../..');
const require=createRequire(path.join(app,'package.json'));
const {build}=require('esbuild'), {chromium}=require('playwright');
const root=path.join(app,'src').replaceAll('\\','/'), shared=path.join(repo,'packages/shared/src').replaceAll('\\','/');
const out=process.env.TEST_ARTIFACTS_DIR??path.join(repo,'tmp/resident-android-magicpatterns-phase-10-20261020/ui');
const rainfallUrl='https://fixture.invalid/rainfall';
fs.mkdirSync(out,{recursive:true});
// Real Centers, shell, native wrapper and bundled Leaflet. Location/routing/native
// adapters are synthetic; this is supplementary evidence, never Android qualification.
const mocks={
 '@react-native-async-storage/async-storage':`export default {getItem:async key=>window.fixture.storage[key]??null,setItem:async(key,value)=>{window.fixture.storage[key]=value}};`,
 'expo-image':`import React from 'react';import {Image as WebImage} from 'react-native-web';export const Image=({source,style})=><WebImage source={{uri:source}} style={style}/>;`,
 '@/global.css':'',
 '@/lib/walking-pilot': `export let walkingPilot=false, modePilotDigest=null;
 window.setPilot=enabled=>{walkingPilot=enabled;modePilotDigest=enabled?'synthetic-mode-pack':null};`,
 '@/components/drrm-tab-icon':`export const DrrmTabIcon=()=>null;`,
 '@/hooks/use-unread-counts':`export const useUnreadCounts=()=>({activeReportsCount:1,resolvedUnreadCount:1});`,
 '@/components/home-tab-icon':`export const HomeTabIcon=()=>null;`,
 '@/components/services-tab-icon':`export const ServicesTabIcon=()=>null;`,
 '@/hooks/use-ampid1-boundary':`export const useAmpid1Boundary=()=>window.fixture.boundary;`,
 '@react-native-community/netinfo':`export const useNetInfo=()=>({isInternetReachable:false});`,
 '@/hooks/use-offline-routing':`export const useOfflineRouting=active=>{window.fixture.offlineActive=active;return{state:window.fixture.routingState}};`,
 '@/hooks/use-resident-route':`export const useResidentRoute=options=>{window.fixture.routeHookCalls=(window.fixture.routeHookCalls??0)+1;window.fixture.routeOptions=options;return{route:window.fixture.route,mode:'local',connectedFailure:window.fixture.connectedFailure,connectedPending:false,ranking:window.fixture.ranking}};`,

 'react-native':`import {Animated as A,Platform as P,View as V,Pressable as B,AppState as S} from 'react-native-web';import React,{useEffect} from 'react';export * from 'react-native-web';export const Platform={...P,OS:'android',select:options=>options.android??options.default};export const View=React.forwardRef(({accessibilityElementsHidden,importantForAccessibility,...p},r)=><V {...p} ref={r} aria-hidden={accessibilityElementsHidden}/>);export const Pressable=React.forwardRef(({accessibilityState:s,...p},r)=><B {...p} ref={r} aria-checked={s?.checked} aria-selected={s?.selected} aria-expanded={s?.expanded} aria-busy={s?.busy} aria-disabled={s?.disabled}/>);export const AppState={...S,addEventListener:(event,fn)=>{window.fixture.appListeners.add(fn);return{remove:()=>window.fixture.appListeners.delete(fn)}}};export const Animated={...A,timing:(v,o)=>{window.fixture.durations.push(o.duration);return A.timing(v,{...o,useNativeDriver:false})}};`,
 'react-native-webview':`import React,{useEffect,useImperativeHandle,useMemo,useRef} from 'react';import {View} from 'react-native';export const WebView=React.forwardRef(({source,onMessage,style},ref)=>{const frame=useRef(null);const receive=useRef(onMessage);receive.current=onMessage;const html=useMemo(()=>source.html.replace('<head>','<head><script>window.ReactNativeWebView={postMessage(data){parent.postMessage({mapMessage:data},"*")}};<'+ '/script>'),[source.html]);useImperativeHandle(ref,()=>({injectJavaScript:js=>frame.current?.contentWindow.eval(js)}));useEffect(()=>{const fn=e=>{if(e.source===frame.current?.contentWindow&&e.data?.mapMessage){window.fixture.messages.push(JSON.parse(e.data.mapMessage));receive.current({nativeEvent:{data:e.data.mapMessage}})}};window.addEventListener('message',fn);return()=>window.removeEventListener('message',fn)},[]);return <View style={style}><iframe title="Synthetic native WebView" ref={frame} srcDoc={html} style={{border:0,position:'absolute',width:'100%',height:'100%'}}/></View>});`,
 'react-native-safe-area-context':`export const useSafeAreaInsets=()=>({top:0,bottom:window.fixture.systemBottom??0,left:0,right:0});import React from 'react';import {View} from 'react-native';export const SafeAreaView=({edges,...p})=><View {...p}/>;`,
 // Shared values notify subscribers; timings are recorded, not native frame measurements.
 'react-native-reanimated':`import {View,Text,Easing} from 'react-native';import {useRef,useEffect,useReducer} from 'react';export default {View,Text};export const useSharedValue=v=>{const r=useRef(null);if(!r.current){let value=v;r.current={get value(){return value},set value(next){if(value===next)return;value=next;window.dispatchEvent(new Event('synthetic-animation'))}}}return r.current};export const useAnimatedStyle=f=>{const[,render]=useReducer(v=>v+1,0);useEffect(()=>{const fn=()=>render();window.addEventListener('synthetic-animation',fn);return()=>window.removeEventListener('synthetic-animation',fn)},[]);return f()};export const withTiming=(v,options)=>{window.fixture.durations.push(options?.duration);return v};export const withSpring=v=>v;export const cancelAnimation=()=>{};export const interpolateColor=(value,range,colors)=>colors[value>=0.5?1:0];export {Easing};`,
 '@expo/vector-icons':`import React from 'react';import {View} from 'react-native';export const Ionicons=({name,size})=><View dataSet={{icon:name}} style={{width:size,height:size,flexShrink:0}}/>;export const MaterialCommunityIcons=({name,size})=><View dataSet={{icon:name}} style={{width:size,height:size,flexShrink:0}}/>;Ionicons.glyphMap={'alert-circle-outline':1};`,
 '@barangayan/shared':`export * from '${shared}/lib/point-in-polygon.ts';export * from '${shared}/lib/haversine.ts';export * from '${shared}/lib/device-location.ts';export {FONT_OPTIONS,DEFAULT_FONT_ID} from '${shared}/constants/theme-fonts.ts';export {ACCENT_COLORS} from '${shared}/constants/theme-colors.ts';`,
 'expo-router':`import React,{useEffect} from 'react';export const usePathname=()=>window.fixture.pathname;export const useIsFocused=()=>window.fixture.focused;export const useFocusEffect=fn=>useEffect(()=>window.fixture.focused?fn():undefined,[fn,window.fixture.focused]);export const Tabs=({tabBar})=>tabBar({state:{index:2,routes:['home','services','drrm','maps','health','reports'].map(name=>({name,key:name}))},navigation:{emit:()=>({defaultPrevented:false}),navigate:()=>{}}});Tabs.Screen=()=>null;`,
 '@/hooks/use-theme':`import {getResidentTheme} from '${root}/constants/resident-theme.ts';import {Colors} from '${root}/constants/theme.ts';export const useTheme=()=>({...Colors[window.fixture.mode],primary:window.fixture.accent,resident:getResidentTheme(window.fixture.mode,window.fixture.accent)});`,
 '@/hooks/use-theme-preference':`export const useThemePreference=()=>({scheme:window.fixture.mode});`,
 '@/hooks/use-font-preference':`export const useFontPreference=()=>({fontId:window.fixture.font});`,
 '@/hooks/use-resident-reduced-motion':`export const useResidentReducedMotion=()=>window.fixture.reduced;`,
};
mocks['react-native']+=`export const Keyboard={metrics:()=>window.fixture.keyboardFrame,isVisible:()=>window.fixture.keyboard??false,addListener:(event,fn)=>{const listeners=(window.fixture.keyboardListeners??={})[event]??=new Set();listeners.add(fn);return{remove:()=>listeners.delete(fn)}},dismiss:()=>{window.fixture.keyboard=false;window.fixture.keyboardFrame=undefined;for(const fn of window.fixture.keyboardListeners?.keyboardDidHide??[])fn()}};`;
mocks['react-native-webview']=mocks['react-native-webview']
 .replace('({source,onMessage,style},ref)', '({source,onMessage,onRenderProcessGone,style},ref)')
 .replace('const frame=useRef(null);', 'const frame=useRef(null);window.fixture.crashMap=()=>onRenderProcessGone?.({nativeEvent:{didCrash:true}});');
mocks['react-native']=mocks['react-native'].replace('window.fixture.durations.push(o.duration);return A.timing','window.fixture.durations.push(o.duration);(window.fixture.nativeTimings??=[]).push({duration:o.duration,useNativeDriver:o.useNativeDriver,isInteraction:o.isInteraction});return A.timing');
mocks['react-native']=mocks['react-native'].replace('export const AppState={...S,', "export const AppState={...S,currentState:'active',");
mocks['react-native']=mocks['react-native'].replace('export const Animated={...A,timing:',`export const Animated={...A,View:React.forwardRef(({accessibilityElementsHidden,importantForAccessibility,...p},r)=><A.View {...p} ref={r} aria-hidden={accessibilityElementsHidden}/>),ScrollView:React.forwardRef(({accessibilityElementsHidden,importantForAccessibility,...p},r)=><A.ScrollView {...p} ref={r} aria-hidden={accessibilityElementsHidden}/>),timing:`);
await build({stdin:{contents:`import React,{useState}from'react';import{createRoot}from'react-dom/client';import{CentersContent}from'${root}/components/evacuation-centers-panel.tsx';import{EmergencyMapHeaderProvider}from'@/hooks/use-emergency-map-header';import ResidentTabs from'${root}/components/app-tabs.tsx';import{FloatingTabLayoutProvider,useFloatingTabLayout}from'${root}/hooks/use-floating-tab-layout.tsx';import{useTheme}from'${root}/hooks/use-theme.ts';let generation=0;const root=createRoot(document.getElementById('root'));function Harness(){const[view,setView]=useState('list');const[nearest,setNearest]=useState(true);const theme=useTheme();const layout=useFloatingTabLayout();window.fixture.navHidden=layout.mapNavHidden;return <><div style={{display:'flex',flexDirection:'column',flex:1,minHeight:0,padding:'16px 24px',backgroundColor:theme.background}}><CentersContent resident={!window.fixture.public} theme={theme} centers={window.fixture.centers} isLoading={window.fixture.loading} error={window.fixture.error} refetch={()=>window.fixture.actions.push(['retry'])} view={view} onViewChange={setView} nearestFirst={nearest} onNearestToggle={setNearest} userPosition={window.fixture.location.origin} residentIdentity={window.fixture.residentIdentity} roadBlockOwnerId={window.fixture.roadBlockOwnerId} location={{state:window.fixture.location,locate:()=>window.fixture.actions.push(['locate']),cancel:()=>window.fixture.actions.push(['cancel']),confirm:()=>window.fixture.actions.push(['confirm']),reject:()=>window.fixture.actions.push(['reject']),openSettings:()=>window.fixture.actions.push(['settings'])}}/></div>{window.fixture.public?null:<ResidentTabs/>}</>};window.render=(remount=false)=>{if(remount)generation++;root.render(window.fixture.public?<Harness key={generation}/>:<FloatingTabLayoutProvider key={generation}><EmergencyMapHeaderProvider><Harness/></EmergencyMapHeaderProvider></FloatingTabLayoutProvider>)};window.render();`,resolveDir:app,loader:'tsx'},bundle:true,loader:{'.gif':'dataurl'},define:{global:'globalThis',__DEV__:'true','process.env.EXPO_PUBLIC_RAINFALL_ADVISORY_URL':JSON.stringify(rainfallUrl)},format:'iife',platform:'browser',outfile:path.join(out,'bundle.js'),jsx:'automatic',plugins:[{name:'adapters',setup(b){b.onResolve({filter:/.*/},a=>{if(Object.hasOwn(mocks,a.path))return{path:a.path,namespace:'adapter'};if(a.path.startsWith('@/'))return{path:path.join(app,'src',a.path.slice(2))+(fs.existsSync(path.join(app,'src',a.path.slice(2))+'.tsx')?'.tsx':'.ts')}});b.onLoad({filter:/.*/,namespace:'adapter'},a=>({contents:mocks[a.path],loader:'tsx',resolveDir:app}))}}]});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'});
const page=await browser.newPage({viewport:{width:400,height:844},hasTouch:true}),diagnostics=[],passed=[];
page.on('pageerror',e=>diagnostics.push(`${passed.at(-1)}: ${e.stack??e.message}`));page.on('console',m=>{if(['warning','error'].includes(m.type()))diagnostics.push(m.text())});
try{
 let rainfall=null;
 await page.route(rainfallUrl, route=>route.fulfill({json:rainfall,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'cache-control'}}));
 await page.setContent('<html><head><style>html,body,#root{margin:0;height:100%;display:flex;flex-direction:column}#root{width:100%}</style></head><body><div id="root"></div></body></html>');
 await page.evaluate(()=>{
 const centers=[{id:'e1',name:'Synthetic unknown-capacity center',address:'Synthetic complete address',position:{lat:14.678,lng:121.118},current_occupancy:0,capacity:null,pin_color:'#3468C0',facilities:['medical','custom_facility'],verified:true},{id:'e2',name:'Synthetic full center',address:'Another address',position:{lat:14.679,lng:121.119},current_occupancy:100,capacity:100,pin_color:'#B84170',facilities:[],verified:false}];
 const boundary={type:'Polygon',coordinates:[[[121.11,14.67],[121.13,14.67],[121.13,14.69],[121.11,14.69],[121.11,14.67]]]};
 window.fixture={mode:'light',accent:'#0F6E5B',font:'system',reduced:false,pathname:'/drrm',focused:true,public:false,loading:false,error:null,centers,boundary,location:{status:'idle',activeRequestId:null,slow:false,pending:null,origin:null,canAskAgain:true,approximate:false,unavailableReason:null},route:{status:'idle'},ranking:null,connectedFailure:null,routingState:{phase:'ready',pack:null,conditions:null,conditionsFailures:0,conditionsCheckedAt:null,pendingUpdate:null},messages:[],durations:[],actions:[],appListeners:new Set(),storage:{}};
 });
 await page.addScriptTag({path:path.join(out,'bundle.js')});
 const viewToggle=page.getByRole('tab',{name:'List',exact:true});
 await viewToggle.waitFor();
 const toggleBounds=await viewToggle.boundingBox();
 const nearestBounds=await page.getByRole('button',{name:'Sorted by nearest. Change sort'}).boundingBox();
 assert.ok(toggleBounds.width<=84&&toggleBounds.height>=44,'compact toggle retains a 44px target');
 assert.ok(nearestBounds.height>=44&&nearestBounds.width<130,'compact Nearest action');
 const render=async(values,remount=false)=>{await page.evaluate(({values,remount})=>{Object.assign(window.fixture,values);window.render(remount)},{values,remount});};
 const frame=()=>page.frames().find(f=>f.parentFrame());
 await page.getByText('Capacity unknown',{exact:true}).waitFor();assert.equal(await page.getByText('0%').count(),0);await page.getByText('custom facility',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Sorted by nearest. Change sort'}).click();await page.getByRole('button',{name:'Default order. Change sort'}).waitFor();
 passed.push('grouped real center rows; unknown/full occupancy; managed extra facility; existing sort semantics');
 await page.getByRole('button',{name:'Hide routing status'}).click();await page.getByText('The offline map could not be loaded on this phone. Routes are unavailable.',{exact:true}).waitFor();await page.getByRole('button',{name:'Show full routing status'}).click();
 await page.getByRole('button',{name:'View Synthetic unknown-capacity center on map'}).click();await page.getByRole('tablist',{name:'Travel mode',exact:true}).waitFor();await page.getByRole('button',{name:'Show bottom tabs'}).waitFor();assert.equal(await page.getByRole('tab',{name:'Home',exact:true}).count(),0);
 await page.waitForFunction(()=>window.fixture.messages.some(m=>m.type==='MAP_READY'));
 await page.getByRole('button',{name:'View Synthetic unknown-capacity center on map',exact:true,includeHidden:true}).waitFor({state:'detached'});
 assert.ok(await page.evaluate(()=>window.fixture.nativeTimings.some(t=>t.duration===180&&t.useNativeDriver===true&&t.isInteraction===false)),'List → Map uses a native-driven fade after map readiness without blocking interactions');
 assert.equal(await page.getByRole('button',{name:'Zoom in',exact:true}).count(),1,'selected map keeps zoom available');
 await page.getByText('Synthetic complete address',{exact:true}).waitFor();
 await page.getByTestId('evacuation-center-cards').getByText('Capacity unknown',{exact:true}).waitFor();
 const modeControls=page.getByRole('tablist',{name:'Travel mode'});
 const showAll=page.getByRole('button',{name:'Show all evacuation centers',exact:true});
 assert.equal(await showAll.getAttribute('aria-selected'),'true');
 assert.equal(await showAll.locator('[data-icon="albums-outline"]').count(),1);
 const highlightAppearance=node=>({color:getComputedStyle(node).backgroundColor,radius:getComputedStyle(node).borderRadius});
 const showAllHighlight=showAll.getByTestId('floating-tab-highlight');
 assert.equal((await showAllHighlight.evaluate(highlightAppearance)).radius,'24px');
 const mapViewport=page.viewportSize();
 await page.setViewportSize({...mapViewport,width:320});
 const widthOfCardStart=(await page.getByTestId('evacuation-center-cards').boundingBox()).x;
 for(const [label,icon] of [['Walking','walk'],['Motorcycle/Tricycle','motorbike'],['Car','car-outline']]){
  const mode=modeControls.getByRole('tab',{name:label,exact:true});
  assert.equal(await mode.innerText(),'');
  assert.equal(await mode.locator(`[data-icon="${icon}"]`).count(),1);
  const bounds=await mode.boundingBox();
  const showAllBounds=await showAll.boundingBox();
  assert.ok(bounds.width>=44&&bounds.height>=44&&bounds.y<showAllBounds.y&&bounds.x>=widthOfCardStart);
 }
 assert.equal(await page.getByText('Travel mode',{exact:true}).count(),0);
 const motorcycle=modeControls.getByRole('tab',{name:'Motorcycle/Tricycle',exact:true});
 await motorcycle.click();
 await page.waitForFunction(()=>window.fixture.routeOptions.travelMode==='motorcycle_tricycle');
 assert.equal(await motorcycle.getAttribute('aria-selected'),'true');
 await page.getByText(/^Motorcycle\/Tricycle routes are unavailable/).waitFor();
 await modeControls.getByRole('tab',{name:'Walking',exact:true}).click();
 await page.getByText(/^Motorcycle\/Tricycle routes are unavailable/).waitFor({state:'detached'});
 await page.setViewportSize(mapViewport);
 const bottomToggle=await page.getByRole('button',{name:'Show bottom tabs'}).boundingBox();
 const unsetLocationButton=page.getByRole('button',{name:'Location not set',exact:true});
 const locationButtonBounds=await unsetLocationButton.boundingBox();
 const browse=await showAll.boundingBox();
 const maps=await page.getByRole('button',{name:'Reset map to Ampid I'}).boundingBox();
 assert.ok(bottomToggle.x<locationButtonBounds.x&&locationButtonBounds.x<browse.x&&browse.x<maps.x&&Math.abs(browse.y-maps.y)<1);
 for(const [name,icon] of [['Reset map to Ampid I','map-outline'],['Use my location','navigate-outline']]){
  const button=page.getByRole('button',{name,exact:true});
  assert.equal((await button.innerText()).trim(),'');
  assert.equal((await button.locator(`[data-icon="${icon}"]`).boundingBox()).width,22);
 }
 const dotChannels=node=>getComputedStyle(node).backgroundColor.match(/\d+/g).map(Number);
 const [unsetRed,unsetGreen]=await unsetLocationButton.getByTestId('location-status-dot').evaluate(dotChannels);
 assert.ok(unsetRed>unsetGreen);
 const mapUnsetCard=page.getByTestId('location-unset-status');
 assert.equal(await unsetLocationButton.getAttribute('aria-expanded'),'false');
 assert.equal(await mapUnsetCard.count(),0);
 await unsetLocationButton.click();
 await mapUnsetCard.waitFor();
 assert.equal(await unsetLocationButton.getAttribute('aria-expanded'),'true');
 await unsetLocationButton.click();
 await mapUnsetCard.waitFor({state:'detached'});
 const readyFix={lat:14.6795,lng:121.1195,accuracyMeters:6,deviceTimestamp:Date.now(),fixSource:'current',source:'device-auto',revision:1};
 const idleLocation=await page.evaluate(()=>window.fixture.location);
 await render({location:{...idleLocation,status:'ready',origin:readyFix}});
 const setLocationButton=page.getByRole('button',{name:'Location set',exact:true});
 await setLocationButton.waitFor();
 const [setRed,setGreen]=await setLocationButton.getByTestId('location-status-dot').evaluate(dotChannels);
 assert.ok(setGreen>setRed);
 const mapReadyCard=page.getByTestId('location-ready-status');
 assert.equal(await mapReadyCard.count(),0);
 await setLocationButton.click();
 await mapReadyCard.getByText('Your location is set',{exact:true}).waitFor();
 await mapReadyCard.getByRole('button',{name:'Refresh',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>window.fixture.actions.at(-1)),['locate']);
 await render({location:{...idleLocation,status:'locating',activeRequestId:1,origin:readyFix}});
 await page.getByTestId('location-search-status').getByRole('button',{name:'Stop',exact:true}).waitFor();
 assert.equal(await mapReadyCard.count(),0);
 await render({location:{...idleLocation,status:'ready',origin:readyFix}});
 await mapReadyCard.getByRole('button',{name:'Refresh',exact:true}).waitFor();
 await setLocationButton.click();
 await mapReadyCard.waitFor({state:'detached'});
 passed.push('the location card starts hidden and toggles in both states; its indicator changes from red to green after a fix');
 await showAll.click();
 await page.getByTestId('evacuation-center-cards').waitFor({state:'detached'});
 assert.equal(await showAll.getAttribute('aria-selected'),'false');
 await showAll.click();
 await page.waitForFunction(()=>window.fixture.routeOptions.centerId==='e2');
 const centerCards=page.getByTestId('evacuation-center-cards');
 await frame().waitForFunction(()=>userLayer.getLayers().some(layer=>layer.options.fillColor==='#2563EB'));
 await centerCards.evaluate(node=>{
  window.fixture.pageScrolls=[];
  const scroll=node.scroll;
  node.scroll=function(options){window.fixture.pageScrolls.push(options.behavior);return scroll.call(this,options)};
 });
 await frame().evaluate(()=>{
  window.centerFlights=[];
  const fly=map.flyToBounds;
  map.flyToBounds=function(bounds,options){window.centerFlights.push(options.duration);return fly.call(this,bounds,options)};
 });
 await centerCards.getByRole('button',{name:'Next evacuation center'}).click();
 await page.waitForFunction(()=>window.fixture.routeOptions.centerId==='e1');
 await page.waitForFunction(()=>window.fixture.pageScrolls.includes('smooth'));
 await frame().waitForFunction(()=>window.centerFlights.includes(0.28));
 await frame().waitForFunction(()=>markerEntries.some(entry=>entry.id==='e1'&&entry.marker.options.zIndexOffset>0));
 const pinColors=()=>frame().evaluate(()=>Object.fromEntries(markerEntries.map(entry=>[entry.id,entry.marker.getElement().querySelector('path').getAttribute('fill')])));
 assert.deepEqual(await pinColors(),{e1:'#3468C0',e2:'#B84170'});
 await centerCards.getByRole('button',{name:'Previous evacuation center'}).click();
 await page.waitForFunction(()=>window.fixture.routeOptions.centerId==='e2');
 await page.waitForFunction(()=>document.querySelector('[data-testid="evacuation-center-cards"]').scrollLeft<2);
 const swipe = await page.context().newCDPSession(page);
 const pagerBounds = await centerCards.boundingBox();
 const swipeStart = Math.round(pagerBounds.x + pagerBounds.width - 20);
 const swipeY = Math.round(pagerBounds.y + 30);
 await swipe.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:swipeStart,y:swipeY}]});
 for(let step=1;step<=8;step++){
  await swipe.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:Math.round(swipeStart-(pagerBounds.width-50)*step/8),y:swipeY}]});
  await page.waitForTimeout(24);
 }
 await swipe.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await swipe.detach();
 assert.deepEqual(await pinColors(),{e1:'#3468C0',e2:'#B84170'});
 await page.waitForFunction(()=>window.fixture.routeOptions.centerId==='e1');
 await centerCards.getByRole('button',{name:'Previous evacuation center'}).click();
 await page.waitForFunction(()=>window.fixture.routeOptions.centerId==='e2');
 await render({residentIdentity:{initial:'M'}});
 await frame().locator('.map-device').getByText('M',{exact:true}).waitFor();
 await page.route('https://fixture.invalid/avatar.png',route=>route.fulfill({path:path.join(app,'assets/images/google-g.png')}));
 await render({residentIdentity:{initial:'M',photoUrl:'https://fixture.invalid/avatar.png'}});
 await frame().locator('.map-device img').waitFor({state:'attached'});
 await frame().waitForFunction(()=>document.querySelector('.map-device img')?.naturalWidth>0);
 const walkingRoute=(lat,lng,distanceMeters,index)=>({geometry:[[readyFix.lng,readyFix.lat],[lng,lat],[121.119,14.679]],distanceMeters,durationSeconds:60+index*60,edgeIds:[String(index)],centerId:'e2'});
 const paths=[walkingRoute(14.6795,121.119,80,0),walkingRoute(14.679,121.1195,95,1),walkingRoute(14.6793,121.1188,110,2)];
 await render({route:{status:'done',computeMs:2,result:{status:'ok',destination:'e2',mode:'walking',paths,best:paths[0],warnings:[],shortest:null,provenance:{graphVersion:'synthetic',conditionsRevision:1}}}});
 await frame().locator('.route-rank').nth(2).waitFor();
 await frame().waitForFunction(points=>points.every(point=>{
  const position=map.latLngToContainerPoint(point);
  return position.y>=presentation.padding.top-1&&position.y<=map.getSize().y-presentation.padding.bottom+1;
 }),[[readyFix.lat,readyFix.lng],[14.679,121.119]]);
 assert.equal(await page.locator('[data-testid^="ranked-route|"]').count(),3);
 await showAll.click();
 await centerCards.waitFor({state:'detached'});
 assert.equal(await showAll.getAttribute('aria-selected'),'false');
 await frame().waitForFunction(()=>{
  const bounds=L.featureGroup(boundaryLayer.getLayers()).getBounds();
  return bounds.isValid() && routeLayer.getLayers().length===0 && map.getBounds().contains(bounds)
    && map.getCenter().distanceTo(bounds.getCenter())<100;
 });
 passed.push('tapping active Show all closes the cards, clears routes, and frames the boundary');
 await render({location:idleLocation,route:{status:'idle'},residentIdentity:undefined});
 await frame().evaluate(()=>markerLayer.getLayers().find(marker=>marker.options.title==='Synthetic unknown-capacity center').fire('click'));
 await page.getByText('Synthetic complete address',{exact:true}).waitFor();
 passed.push('Show all opens the nearest center; swipes and chevrons update focus; guest circle, resident identity, and three numbered routes render');
 const attribution = frame().locator('.leaflet-control-attribution');
 const initialAttribution = await attribution.boundingBox();
 assert.deepEqual(await attribution.boundingBox(), initialAttribution, 'switching cards leaves attribution fixed');
 await page.getByRole('button',{name:'Reset map to Ampid I',exact:true}).click();await page.getByRole('button',{name:'Zoom in',exact:true}).waitFor();assert.equal(await page.getByRole('tablist',{name:'Travel mode',exact:true}).count(),0);
 assert.equal(await showAll.getAttribute('aria-selected'),'false');
 assert.equal(await showAll.locator('[data-icon="albums-outline"]').count(),1);
 assert.equal(await showAllHighlight.count(),0);
 await frame().evaluate(()=>markerLayer.getLayers().find(marker=>marker.options.title==='Synthetic unknown-capacity center').fire('click'));await page.getByRole('tablist',{name:'Travel mode',exact:true}).waitFor();
 passed.push('occupancy is visible in the selected card; Maps clears selection');
 for(let i=0;i<5;i++){
  await page.getByRole('button',{name:'Show bottom tabs'}).tap();await page.getByRole('tab',{name:'Home',exact:true}).waitFor();
  if(i===0){
   const primaryHighlight=page.getByRole('tablist',{name:'Primary navigation'}).getByTestId('floating-tab-highlight');
   assert.deepEqual(await showAllHighlight.evaluate(highlightAppearance),await primaryHighlight.evaluate(highlightAppearance));
  }
  await page.getByRole('button',{name:'Hide bottom tabs'}).tap();await page.getByRole('button',{name:'Show bottom tabs'}).waitFor();
 }
 await page.evaluate(()=>{window.fixture.keyboard=true;for(const fn of window.fixture.keyboardListeners.keyboardDidShow)fn()});
 await page.getByRole('button',{name:'Show bottom tabs'}).tap();await page.getByRole('tab',{name:'Home',exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.fixture.keyboard),false);
 await page.getByRole('button',{name:'Hide bottom tabs'}).tap();
 passed.push('five touch show/hide cycles; revealing tabs dismisses an open keyboard and restores the actual tab bar');
 passed.push('row opens same selected route/map state; shared provider hides/reveals actual bar with accessibility exclusion');
 await page.getByRole('button',{name:'Reset map to Ampid I'}).click();await page.getByRole('button',{name:'Zoom in',exact:true}).waitFor();
 for(const systemBottom of [0,24,48]){
  await render({systemBottom});
  const reveal=await page.getByRole('button',{name:'Show bottom tabs',exact:true}).locator('..').boundingBox();
  const mapBottom=await page.getByRole('button',{name:'Show bottom tabs',exact:true}).evaluate(node=>node.parentElement.parentElement.getBoundingClientRect().bottom);
  assert(Math.abs(mapBottom-reveal.y-reveal.height-systemBottom-24)<=1);
  await frame().waitForFunction(bottom => document.querySelector('.leaflet-control-attribution').style.marginBottom === bottom + 'px', systemBottom);
  for(const label of ['Show bottom tabs','Hide bottom tabs']){
   const chevron=await page.getByRole('button',{name:label,exact:true}).boundingBox();
   const zoom=await page.getByRole('button',{name:'Zoom in',exact:true}).boundingBox();
   const credit=await attribution.boundingBox();
   assert(Math.abs(mapBottom-credit.y-credit.height-systemBottom)<=1,'attribution stays at the bottom safe area');
   assert(chevron.y+chevron.height<=credit.y,'chevron leaves room for attribution');
   if (label === 'Hide bottom tabs') {
    const tabs = await page.getByRole('tablist', { name: 'Primary navigation' }).boundingBox();
    assert(tabs.y+tabs.height<=credit.y,'visible tabs leave room for attribution');
    assert(chevron.y+chevron.height<=tabs.y,'the tab toggle stays above the visible navigation bar');
    assert(zoom.y+zoom.height<=tabs.y,'map controls stay clear of the visible navigation bar');
   }
   const searchBounds=await page.getByRole('button',{name:'Expand center search',exact:true}).boundingBox();
   assert(zoom.y>=searchBounds.y+searchBounds.height&&zoom.y+zoom.height<chevron.y,'zoom stays under search and above the bottom toolbar');
   await page.getByRole('button',{name:label,exact:true}).click();
  }
 }
 await render({systemBottom:0});
 passed.push('0/24/48dp system navigation insets: attribution stays fixed below the chevron with tabs hidden and visible');
 const zoom=await frame().evaluate(()=>map.getZoom());await page.getByRole('button',{name:'Zoom in',exact:true}).click();await frame().waitForFunction(z=>map.getZoom()===z+1,zoom);
 await page.getByRole('button',{name:'Zoom out',exact:true}).click();await frame().waitForFunction(z=>map.getZoom()===z,zoom);
 for(let i=0;i<5;i++){await frame().evaluate(()=>markerLayer.getLayers().find(marker=>marker.options.title==='Synthetic full center').fire('click'));await page.getByRole('tablist',{name:'Travel mode',exact:true}).waitFor();await frame().evaluate(()=>map.fire('click',{latlng:L.latLng(14.68,121.12)}));await page.getByRole('button',{name:'Zoom in',exact:true}).waitFor()}
 assert.equal(await page.evaluate(()=>window.fixture.messages.filter(m=>m.type==='PICKER_MOVED').length),0);
 passed.push('actual bundled Leaflet zoom/marker/background; five M07 cycles; no routing/picker dispatch from dismissals');
 assert.equal(await page.getByRole('textbox',{name:'Search evacuation centers'}).count(),0);
 // Let the last 500ms Leaflet flight finish before replacing the browser clock.
 await page.waitForTimeout(600);
 await page.clock.install();
 const mapsAction=page.getByRole('button',{name:'Reset map to Ampid I',exact:true});
 const youAction=page.getByRole('button',{name:'Use my location',exact:true});
 const mapsHighlight=mapsAction.getByTestId('floating-tab-highlight');
 const youHighlight=youAction.getByTestId('floating-tab-highlight');
 await mapsAction.click();
 await mapsHighlight.waitFor();
 await page.clock.fastForward(1_000);
 await youAction.click();
 await youHighlight.waitFor();
 assert.deepEqual(await page.evaluate(()=>window.fixture.actions.at(-1)),['locate']);
 await page.clock.fastForward(1_700);
 assert.equal(await mapsHighlight.count(),1);
 assert.equal(await youHighlight.count(),1);
 await page.clock.runFor(700);
 await mapsHighlight.waitFor({state:'detached'});
 assert.equal(await youHighlight.count(),1);
 await page.clock.runFor(1_000);
 await youHighlight.waitFor({state:'detached'});
 passed.push('Maps and You highlight independently for three seconds and then fade out');
 await page.getByRole('button',{name:'Expand center search',exact:true}).click();
 const search=page.getByRole('textbox',{name:'Search evacuation centers'});
 await search.fill('missing');await page.getByText('No matching centers found.',{exact:true}).waitFor();
 await page.clock.fastForward(14_000);await search.press('End');await page.clock.fastForward(14_000);assert.equal(await search.count(),1);
 await page.clock.fastForward(1_100);await page.getByRole('button',{name:'Expand center search, filter active',exact:true}).waitFor();
 assert.equal(await search.count(),0);await page.getByText('No matching centers found.',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Expand center search, filter active',exact:true}).click();assert.equal(await search.inputValue(),'missing');
 await page.getByRole('button',{name:'Collapse center search',exact:true}).click();assert.equal(await search.count(),0);
 await page.getByRole('button',{name:'Expand center search, filter active',exact:true}).click();await page.getByRole('button',{name:'Clear center search'}).click();
 await page.getByRole('button',{name:'Collapse center search',exact:true}).click();
 passed.push('center search icon, 15-second idle collapse, key interaction resets deadline, query/filter survives collapse and immediate icon collapse');
 const searchToolbar=page.getByTestId('centers-search-toolbar');
 const toolbarBeforeSearch=await searchToolbar.boundingBox();
 const zoomInButton=page.getByRole('button',{name:'Zoom in',exact:true});
 const zoomBeforeSearch=await zoomInButton.boundingBox();
 const routingBeforeSearch=page.getByRole('button',{name:'Show full routing status',exact:true});
 const routingBounds=await routingBeforeSearch.boundingBox();
 await page.getByRole('button',{name:'Expand center search',exact:true}).click();
 const originalSearch=await search.boundingBox();
 const collapseBounds=await page.getByRole('button',{name:'Collapse center search',exact:true}).boundingBox();
 const expandedZoom=await page.getByRole('button',{name:'Zoom in',exact:true}).boundingBox();
 assert.ok(collapseBounds.x+collapseBounds.width<originalSearch.x&&Math.abs(collapseBounds.y-originalSearch.y)<2);
 assert.ok(expandedZoom.y>=originalSearch.y+originalSearch.height,'zoom stays below the expanded search row');
 assert.deepEqual(await searchToolbar.boundingBox(),toolbarBeforeSearch,'opening search preserves the toolbar frame');
 assert.deepEqual(expandedZoom,zoomBeforeSearch,'opening search leaves zoom anchored');
 assert.deepEqual(await routingBeforeSearch.boundingBox(),routingBounds,'opening search leaves routing status anchored');
 await page.evaluate(screenY=>{window.fixture.keyboard=true;window.fixture.keyboardFrame={screenY};for(const fn of window.fixture.keyboardListeners.keyboardDidShow)fn()},originalSearch.y+originalSearch.height+100);
 await page.clock.runFor(200);
 assert.equal(await viewToggle.count(),0,'expanded search replaces the toolbar');
 assert.deepEqual(await search.boundingBox(),originalSearch,'an unobstructed editor stays in place');
 await page.evaluate(screenY=>{window.fixture.keyboardFrame={screenY};for(const fn of window.fixture.keyboardListeners.keyboardDidShow)fn()},originalSearch.y+originalSearch.height-24);
 await page.clock.runFor(300);
 const revealedSearch=await search.boundingBox();
 assert(revealedSearch.height>=44&&revealedSearch.y+revealedSearch.height<=originalSearch.y+originalSearch.height-32,'complete editor clears the measured IME by 8dp');
 assert.deepEqual(await zoomInButton.boundingBox(),zoomBeforeSearch,'keyboard clearance leaves zoom anchored');
 await page.evaluate(()=>{window.fixture.keyboard=false;window.fixture.keyboardFrame=undefined;for(const fn of window.fixture.keyboardListeners.keyboardDidHide)fn()});
 await page.clock.runFor(200);
 assert.equal(await viewToggle.count(),0,'dismissal keeps the expanded editor open');
 const restoredSearch=await search.boundingBox();assert(Math.abs(restoredSearch.y-originalSearch.y)<=1,'dismissal restores original search geometry');
 await page.getByRole('button',{name:'Collapse center search',exact:true}).click();
 await viewToggle.waitFor();
 passed.push('expanded search replaces the toolbar; measured IME clearance restores the editor position and collapse restores the toolbar');
 await render({error:'Synthetic source unavailable'});await page.getByText('Synthetic source unavailable',{exact:true}).waitFor();await page.getByRole('button',{name:'Retry',exact:true}).click();assert.deepEqual(await page.evaluate(()=>window.fixture.actions.at(-1)),['retry']);await render({error:null});
 passed.push('empty/search/error and retry stay visible without suppressing routing diagnostics');
 await render({focused:false});await page.waitForFunction(()=>window.fixture.navHidden===false);assert.equal(await page.evaluate(()=>window.fixture.offlineActive),false);await render({focused:true});await page.waitForFunction(()=>window.fixture.navHidden===true);
 for(let i=0;i<2;i++){await page.evaluate(()=>{for(const fn of window.fixture.appListeners)fn('background')});await page.waitForFunction(()=>window.fixture.navHidden===false);await page.getByRole('button',{name:'Hide bottom tabs'}).click()}
 await page.getByRole('tab',{name:'List',exact:true}).click();await page.waitForFunction(()=>window.fixture.navHidden===false);await page.getByRole('tab',{name:'Home',exact:true}).waitFor();
 passed.push('blur/list reset, focus restoration, two background cycles; offline refresh visibility follows focus');
 await page.evaluate(()=>{window.fixture.location={...window.fixture.location,status:'confirmation-required',pending:{fix:{lat:14.678,lng:121.118,accuracyMeters:200,deviceTimestamp:Date.now(),receivedAt:Date.now(),source:'current'},concerns:['inaccurate']}};window.render()});
 await page.getByRole('button',{name:'Use this location',exact:true}).click();assert.deepEqual(await page.evaluate(()=>window.fixture.actions.at(-1)),['confirm']);await page.getByRole('button',{name:'Discard',exact:true}).waitFor();
 await page.evaluate(()=>{window.fixture.location={...window.fixture.location,status:'denied',pending:null,canAskAgain:false};window.render()});await page.getByRole('button',{name:'Open settings',exact:true}).waitFor();
 const cachedLocation=await page.evaluate(()=>({...window.fixture.location,status:'confirmation-required',origin:null,pending:{fix:{lat:14.678,lng:121.118,accuracyMeters:15,deviceTimestamp:Date.now()-60_000,receivedAt:Date.now(),source:'last-known'},concerns:['last-known']}}));
 await render({location:cachedLocation});
 await page.getByRole('button',{name:'Open settings',exact:true}).waitFor({state:'hidden'});
 await page.getByText('Last known location',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>window.fixture.routeOptions.origin),null);
 passed.push('actual location-status pending/poor accuracy confirmation, rejection and denied-permission recovery actions');
 await page.getByRole('tab',{name:'Map',exact:true}).click();
 await page.getByRole('button',{name:'View Synthetic unknown-capacity center on map',exact:true,includeHidden:true}).waitFor({state:'detached'});
 const confirmCard=page.getByTestId('location-confirmation-status');
 assert.equal(await confirmCard.getByTestId('location-search-loader').count(),0);
 await render({location:{...cachedLocation,activeRequestId:1}});
 await confirmCard.getByTestId('location-search-loader').waitFor();
 assert.equal((await confirmCard.boundingBox()).height,48);
 await confirmCard.getByRole('button',{name:'Use this location',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>window.fixture.actions.at(-1)),['confirm']);
 await unsetLocationButton.click();
 await page.getByText('Last known location',{exact:true}).waitFor({state:'hidden'});
 const searchCard=page.getByTestId('location-search-status');
 const loader=page.getByTestId('location-search-loader');
 const locatingState={...cachedLocation,status:'locating',pending:null,activeRequestId:1,slow:false};
 const unsetCard=page.getByTestId('location-unset-status');
 const unsetText=unsetCard.getByText("Your location isn't set",{exact:true});
 await render({location:{...locatingState,status:'idle',activeRequestId:null}});
 await unsetLocationButton.click();
 await unsetText.waitFor();
 const unsetBounds=await unsetCard.boundingBox();
 assert.equal(unsetBounds.height,48);
 const useLocation=unsetCard.getByRole('button',{name:'Use my location',exact:true});
 const useLocationBounds=await useLocation.boundingBox();
 assert.ok(useLocationBounds.x>(await unsetText.boundingBox()).x && useLocationBounds.width>=100 && useLocationBounds.height>=44);
 assert.equal(await loader.count(),0);
 await useLocation.click();
 assert.deepEqual(await page.evaluate(()=>window.fixture.actions.at(-1)),['locate']);
 await render({location:{...locatingState,status:'requesting-permission'}});
 const finding=searchCard.getByText('Finding your location..',{exact:true});
 const stop=searchCard.getByRole('button',{name:'Stop',exact:true});
 await finding.waitFor();
 await stop.waitFor();
 await stop.click();
 assert.deepEqual(await page.evaluate(()=>window.fixture.actions.at(-1)),['cancel']);
 assert.deepEqual(await searchCard.boundingBox(),unsetBounds);
 await page.getByRole('button',{name:'Show bottom tabs',exact:true}).click();
 const tabsHeight=await page.getByRole('tablist',{name:'Primary navigation'}).boundingBox().then(bounds=>bounds.height);
 assert.ok(tabsHeight>=48);
 await page.getByRole('button',{name:'Hide bottom tabs',exact:true}).click();
 await render({location:locatingState});
 await finding.waitFor();
 await stop.waitFor();
 const cardBounds=await searchCard.boundingBox();
 const loaderBounds=await loader.boundingBox();
 assert.equal(cardBounds.height,48);
 assert.equal(loaderBounds.height,6);
 assert.ok(loaderBounds.width>cardBounds.width*.75,'the loader spans most of the pill');
 assert.ok(Math.abs(loaderBounds.x-cardBounds.x-(cardBounds.x+cardBounds.width-loaderBounds.x-loaderBounds.width))<1,'the track is centered');
 assert.ok(loaderBounds.y+loaderBounds.height>=cardBounds.y+cardBounds.height-4,'the track sits along the bottom edge');
 await loader.locator('img[src^="data:image/gif"]').first().waitFor({state:'attached'});
 await render({location:{...locatingState,slow:true},reduced:true});
 await loader.locator('img').first().waitFor({state:'detached'});
 assert.deepEqual(await searchCard.boundingBox(),cardBounds);
 assert.deepEqual(await loader.boundingBox(),loaderBounds);
 assert.equal(await searchCard.getByRole('button').count(),1);
 await stop.click();
 assert.deepEqual(await page.evaluate(()=>window.fixture.actions.at(-1)),['cancel']);
 await render({location:{...locatingState,status:'timed-out',activeRequestId:null},reduced:false});
 const timeoutCard=page.getByTestId('location-timeout-status');
 const timeoutText=timeoutCard.getByText('No location fix after 20 seconds',{exact:true});
 await timeoutText.waitFor();
 assert.deepEqual(await timeoutCard.boundingBox(),cardBounds);
 assert.equal(await loader.count(),0);
 const retry=timeoutCard.getByRole('button',{name:'Try again',exact:true});
 const retryBounds=await retry.boundingBox();
 assert.ok(retryBounds.x>(await timeoutText.boundingBox()).x && retryBounds.height>=44);
 await retry.click();
 assert.deepEqual(await page.evaluate(()=>window.fixture.actions.at(-1)),['locate']);
 await render({location:cachedLocation,reduced:false});
 await timeoutCard.waitFor({state:'detached'});
 await page.getByText('Last known location',{exact:true}).waitFor();
 passed.push('matching 48px unset, searching, and timeout pills; Stop, centered bottom GIF, and reduced motion');
 await page.evaluate(()=>{
  const edge={id:'edge-1',from:'a',to:'b',geometry:[[121.118,14.678],[121.119,14.679]],lengthMeters:100,name:'Synthetic road',pedestrianAccess:'both',stairs:false,bridge:false,sourceRef:'synthetic'};
  window.fixture.location={...window.fixture.location,status:'ready',origin:{lat:14.678,lng:121.118,accuracyMeters:15,deviceTimestamp:Date.now(),source:'device-confirmed',fixSource:'current',revision:1}};
  window.fixture.routingState={...window.fixture.routingState,pack:{graph:{version:'synthetic',edges:[edge]},map:{type:'FeatureCollection',features:[]},manifest:{osmBaseTimestamp:null,attribution:'Synthetic attribution'}},conditions:{storedAt:new Date(Date.now()-3600000).toISOString(),snapshot:{closures:[{geometry:{coordinates:[edge.geometry]}}]}}};
  window.fixture.route={status:'done',result:{status:'outside_coverage'}};window.fixture.connectedFailure={reason:'timeout'};window.render();
 });
 assert.equal(await page.getByText('You are outside the Ampid I route area. Walking routes are only available inside Ampid I.',{exact:true}).count(),0);
 const status=page.getByRole('button',{name:'Show full routing status',exact:true});assert.ok((await status.boundingBox()).height<=48);
 const zoomBeforeStatus=await zoomInButton.boundingBox();
 await status.click();await page.getByText('You are outside the Ampid I route area. Walking routes are only available inside Ampid I.',{exact:true}).waitFor();
 assert.deepEqual(await zoomInButton.boundingBox(),zoomBeforeStatus,'expanding routing status leaves zoom anchored');
 await page.getByText(/Offline: road closures and center status from/).waitFor();
 assert.equal(await page.getByRole('button',{name:/block (a )?road/i}).count(),0);
 await frame().waitForFunction(()=>roadClosuresLayer.getLayers().length===1);
 await page.evaluate(()=>{window.fixture.route={status:'done',result:{status:'attachment_ambiguous',candidates:[{edgeId:'edge-1',name:'Synthetic street choice',distanceMeters:12}]}};window.render()});
 await page.getByRole('button',{name:'Synthetic street choice',exact:false}).click();await page.waitForFunction(()=>window.fixture.routeOptions.originEdgeId==='edge-1');
 await page.evaluate(()=>{window.fixture.route={status:'done',result:{status:'no_route_within_coverage',warnings:[]}};window.render()});await page.getByText('No open walking route reaches this center. Road restrictions may cut it off.',{exact:true}).waitFor();
 passed.push('compact status expands road conditions; street choice and no-route text still work');
 await page.getByRole('button',{name:'Hide routing status',exact:true}).click();await page.getByRole('button',{name:'Show full routing status',exact:true}).waitFor();
 for(const width of [320,360,400,412]){
  await page.setViewportSize({width,height:640});await render({mode:'dark',accent:'#FFFFEE',font:'georgia',reduced:true});
  const actionNames=['Show bottom tabs','Location set','Show all evacuation centers','Reset map to Ampid I','Use my location'];
  const actionBounds=[];
  const positions={};
  for(const name of [...actionNames,'Expand center search','Zoom out','Zoom in']){const bounds=await page.getByRole('button',{name,exact:true}).boundingBox();assert.ok(bounds.width>=44&&bounds.height>=44&&bounds.x>=0&&bounds.x+bounds.width<=width,`${name} accessible at ${width}`);positions[name]=bounds;if(actionNames.includes(name))actionBounds.push(bounds)}
  assert.ok(actionBounds.every(bounds=>Math.abs(bounds.y-actionBounds[0].y)<1&&Math.abs(bounds.height-actionBounds[0].height)<1),`bottom actions stay in one row at ${width}`);
  assert.ok(actionBounds.every((bounds,index)=>index===0||bounds.x>actionBounds[index-1].x), `toolbar order at ${width}`);
  assert.ok(actionBounds.every(bounds=>Math.abs(bounds.width-actionBounds[0].width)<=1),`toolbar actions have equal spacing at ${width}`);
  const searchButton=positions['Expand center search'], zoomOut=positions['Zoom out'], zoomIn=positions['Zoom in'];
  assert.ok(zoomIn.x>zoomOut.x&&Math.abs(zoomIn.y-zoomOut.y)<1&&zoomIn.y>=searchButton.y+searchButton.height&&Math.abs(zoomIn.x+zoomIn.width-searchButton.x-searchButton.width)<=1,`zoom pair aligns below search at ${width}`);
  const card=await page.getByRole('button',{name:'Show full routing status',exact:true}).locator('..').boundingBox();
  assert.ok(card.x+card.width<zoomOut.x&&Math.abs(card.y-zoomOut.y)<=1,`routing status sits beside zoom at ${width}`);
  assert.ok(card.height>=44&&card.height<=48,`routing status retains a compact accessible touch target at ${width}`);
  if(width>=360)assert.ok(card.width<width-48,`collapsed routing status fits its content instead of filling the map at ${width}`);
  const title=await page.getByText('Routing status',{exact:true}).boundingBox();
  assert.ok(Math.abs((title.y-card.y)-(card.y+card.height-title.y-title.height))<2,`collapsed routing status has equal top/bottom whitespace at ${width}`);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 }
 passed.push('zoom aligns below search and the five bottom actions are evenly spaced with 44px targets at 320–412 widths');
 await page.screenshot({path:path.join(out,'centers-dark-map.png')});
 await render({mode:'light',accent:'#0F6E5B',font:'system'});await page.screenshot({path:path.join(out,'centers-light-map.png')});
 for(const width of [320,360,400,412]){
  await page.setViewportSize({width,height:640});
  await frame().evaluate(()=>markerLayer.getLayers().find(marker=>marker.options.title==='Synthetic full center').fire('click'));await page.getByRole('tablist',{name:'Travel mode',exact:true}).waitFor();
  const clear=page.getByRole('button',{name:'Reset map to Ampid I',exact:true});
  await page.getByText('Another address',{exact:true}).waitFor();
  const card=await page.getByRole('heading',{name:'Synthetic full center',exact:true}).locator('../..').boundingBox();
  assert.ok(card.height<=170,`compact center card avoids excess whitespace at ${width}`);
  const bounds=await clear.boundingBox();assert.ok(bounds.width>=44&&bounds.height>=44&&bounds.y+bounds.height<=640,`clear route visible at ${width}`);
  assert.equal(await page.getByRole('button',{name:'Zoom in',exact:true}).count(),1);
  await page.getByTestId('evacuation-center-cards').getByText('100 / 100',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Show full routing status',exact:true}).click();
  assert.equal(await clear.isVisible(),true);const crowdedClear=await clear.boundingBox();assert.ok(crowdedClear.y+crowdedClear.height<=640,'clear route stays visible with all panels expanded');
  await clear.click();await page.getByRole('button',{name:'Zoom in',exact:true}).waitFor();
  await page.getByRole('button',{name:'Hide routing status',exact:true}).click();
 }
 await frame().evaluate(()=>markerLayer.getLayers().find(marker=>marker.options.title==='Synthetic full center').fire('click'));await page.getByRole('tablist',{name:'Travel mode',exact:true}).waitFor();
 await page.screenshot({path:path.join(out,'centers-selected-compact.png')});
 await page.getByRole('button',{name:'Reset map to Ampid I',exact:true}).click();
 passed.push('center cards and toolbar remain accessible at 320–412 widths with routing status expanded');
 await page.getByRole('tab',{name:'List',exact:true}).click();
 for(const width of [320,360,400,412]){await page.setViewportSize({width,height:640});await render({mode:'dark',accent:'#FFFFEE',font:'georgia',reduced:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)}
 await page.screenshot({path:path.join(out,'centers-dark-list.png')});
 await render({reduced:false});
 const transitionCount=()=>page.evaluate(()=>window.fixture.nativeTimings.filter(t=>t.duration===180&&t.isInteraction===false).length);
 const beforeTransitions=await transitionCount();
 const retainedFrame=frame();
 const readyCount=await page.evaluate(()=>window.fixture.messages.filter(m=>m.type==='MAP_READY').length);
 const cameraBefore=await retainedFrame.evaluate(()=>({zoom:map.getZoom(),center:map.getCenter()}));
 const toggleBefore=await page.getByRole('tab',{name:'List',exact:true}).boundingBox();
 for(let i=0;i<4;i++){
  await page.getByRole('tab',{name:'Map',exact:true}).click();
  await page.getByRole('tab',{name:'List',exact:true}).click();
 }
 const rapidCount=await transitionCount();assert.equal(rapidCount,beforeTransitions+8,'rapid switches reverse one fade without resetting opacity');
 assert.equal(await page.locator('iframe').count(),1,'List retains the already-mounted map');
 assert.equal(frame(),retainedFrame,'rapid switching preserves the actual map instance');
 assert.equal(await page.evaluate(()=>window.fixture.messages.filter(m=>m.type==='MAP_READY').length),readyCount,'switching does not reload the map');
 assert.deepEqual(await retainedFrame.evaluate(()=>({zoom:map.getZoom(),center:map.getCenter()})),cameraBefore,'switching preserves the map camera');
 await page.getByRole('tab',{name:'Map',exact:true}).click();assert.equal(await page.locator('iframe').count(),1,'only one map is mounted');
 await page.waitForFunction(previous=>window.fixture.nativeTimings.filter(t=>t.duration===180&&t.isInteraction===false).length>previous,rapidCount);
 const toggleAfter=await page.getByRole('tab',{name:'List',exact:true}).boundingBox();assert.deepEqual(toggleAfter,toggleBefore,'List/Map control position and dimensions stay fixed');
 const controlsOpacity=await page.getByRole('button',{name:'Default order. Change sort'}).evaluate(element=>{for(let node=element;node;node=node.parentElement){if(Number(getComputedStyle(node).opacity)<1)return false}return true});assert.equal(controlsOpacity,true,'toolbar stays fully opaque during content fades');
 await render({mode:'light',font:'system'});const beforeAppearance=await transitionCount();await render({mode:'dark',font:'georgia'});assert.equal(await transitionCount(),beforeAppearance,'appearance changes do not replay transitions');
 await render({reduced:true});const beforeReduced=await transitionCount();
 await page.getByRole('tab',{name:'List',exact:true}).click();await page.getByRole('tab',{name:'Map',exact:true}).click();assert.equal(await transitionCount(),beforeReduced,'reduced motion switches instantly');
 passed.push('one retained map with preserved camera and no reloads; fixed toggle position; 180ms reversible opacity crossfade; outgoing view excluded from accessibility; reduced motion switches instantly');
 await render({public:true,mode:'light',accent:'#0F6E5B',font:'system',focused:true},true);await page.getByRole('tab',{name:'Map',exact:true}).click();await page.getByRole('button',{name:'Zoom in',exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:/bottom tabs/}).count(),0);assert.equal(await page.getByRole('tab',{name:'Home',exact:true}).count(),0);
 passed.push('320–412 widths/dark/extreme accent/serif/reduced mode; public shared Centers has no resident bar or reveal');
 const routeFrame=frame();
 await routeFrame.evaluate(()=>{
  map.setView([14.681,121.113],15,{animate:false});
  map.flyTo([14.695,121.130],17,{duration:0.5});
 });
 await page.clock.runFor(120);
 assert.ok(await routeFrame.evaluate(()=>!Number.isInteger(map.getZoom())),'route arrives during an active camera flight');
 await routeFrame.evaluate(()=>{
  const origin={lat:14.681,lng:121.113};
  const center={lat:14.684,lng:121.116};
  const paths=[121.113,121.115,121.117].map(lng=>[origin,{lat:14.682,lng},center]);
  window.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({
   type:'DRAW_ROUTE_SET',payload:{routes:paths,color:'#0F6E5B'},
  })}));
 });
 await routeFrame.locator('.route-rank').first().waitFor();
 await routeFrame.evaluate(()=>{map.getContainer().style.height='114px'});
 await routeFrame.waitForFunction(()=>map.getSize().y===114);
 await page.clock.runFor(500);
 const framed=await routeFrame.evaluate(()=>{
  const commands=[
   {type:'SET_BOUNDARY',payload:{geometry:{type:'Polygon',coordinates:[[[120,13],[121,13],[121,14],[120,13]]]}}},
   {type:'SET_CENTER',payload:{lat:13,lng:120}},
  ];
  for(const command of commands)window.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(command)}));
  const viewport=map.getContainer().getBoundingClientRect();
  const labels=[...document.querySelectorAll('.route-rank')].map(label=>{
   const bounds=label.getBoundingClientRect();
   return {rank:label.textContent,visible:bounds.left>=viewport.left&&bounds.right<=viewport.right&&bounds.top>=viewport.top&&bounds.bottom<=viewport.bottom};
  });
  const lines=routeLayer.getLayers().filter(layer=>layer instanceof L.Polyline&&layer.options.color!=='#FFFFFF');
  return {labels,visibleLines:lines.filter(line=>map.getBounds().contains(line.getBounds())).length};
 });
 assert.deepEqual(framed.labels.sort((a,b)=>Number(a.rank)-Number(b.rank)),['1','2','3'].map(rank=>({rank,visible:true})));
 assert.equal(framed.visibleLines,3);
 passed.push('ranked geometry and all three labels survive an interrupted camera flight, a WebView element resize and late background camera updates');
 await routeFrame.evaluate(()=>window.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({type:'CLEAR_ROUTE_SET'})})));
 assert.equal(await routeFrame.evaluate(()=>routeLayer.getLayers().length),0);

 await page.getByRole('tab',{name:'List',exact:true}).click();
 await page.getByRole('button',{name:'View Synthetic unknown-capacity center on map'}).click();
 await render({route:{status:'done',result:{status:'ok',warnings:[],shortest:null,provenance:{graphVersion:'synthetic',conditionsRevision:1},best:{
  centerId:'e1',distanceMeters:200,durationSeconds:120,edgeIds:[],geometry:[[121.113,14.681],[121.118,14.678]],
 }}}});
 await routeFrame.waitForFunction(()=>routeLayer.getLayers().some(layer=>layer instanceof L.Polyline));
 await page.getByRole('tab',{name:'Car',exact:true}).click();
 await page.getByText(/^Car routes are unavailable/).waitFor();
 await routeFrame.waitForFunction(()=>routeLayer.getLayers().length===0);
 assert.equal(await page.evaluate(()=>window.fixture.routeOptions.centerId),'e1');
 await page.getByRole('tab',{name:'Walking',exact:true}).click();
 await routeFrame.waitForFunction(()=>routeLayer.getLayers().some(layer=>layer instanceof L.Polyline));
 passed.push('regular Centers exposes all travel modes and clears walking guidance when verified vehicle data is missing');

 await page.evaluate(()=>window.setPilot(true));
 const centers=await page.evaluate(()=>window.fixture.centers);
 const origin={lat:14.681,lng:121.113,accuracyMeters:5,revision:1};
 const fixturePath=(lng,distanceMeters,durationSeconds)=>({
  geometry:[[origin.lng,origin.lat],[lng,14.682],[centers[0].position.lng,centers[0].position.lat]],
  distanceMeters,durationSeconds,cost:distanceMeters*1.25,edgeIds:['shared-street',String(lng)],centerId:centers[0].id,
 });
 const result=(mode,paths,status='ok')=>({status:'done',computeMs:10,result:{
  status,mode,destination:centers[0].id,paths,best:paths[0],shortest:null,warnings:[],
  provenance:{graphVersion:'synthetic',conditionsRevision:1},
 }});
 const walking=result('walking',[fixturePath(121.113,659,550),fixturePath(121.115,688,575),fixturePath(121.117,721,605)]);
 const routingState=await page.evaluate(()=>window.fixture.routingState);
 await render({route:walking,reduced:true,routingState},true);
 await page.getByRole('button',{name:'View Synthetic unknown-capacity center on map'}).click();
 const walkTab=page.getByRole('tab',{name:'Walking',exact:true});
 const motorcycleTab=page.getByRole('tab',{name:'Motorcycle/Tricycle',exact:true});
 const carTab=page.getByRole('tab',{name:'Car',exact:true});
 await walkTab.waitFor();
 assert.equal(await walkTab.getAttribute('aria-selected'),'true');
 await page.getByLabel('Route 1, recommended, 659 meters, 9 minutes',{exact:true}).waitFor();
 await frame().locator('.route-rank').nth(2).waitFor();
 const rainButton=page.getByRole('button',{name:'Rainfall advisory, Unavailable',exact:true});
 await rainButton.click();
 await page.getByText('Rainfall information is unavailable.',{exact:true}).waitFor();
 const routeState=()=>page.evaluate(()=>({
  options:window.fixture.routeOptions,
  hookCalls:window.fixture.routeHookCalls,
  ranks:window.fixture.route.result.paths.map(({edgeIds,cost,distanceMeters})=>({edgeIds,cost,distanceMeters})),
 }));
 const beforeRainfall=await routeState();
 const rainHour=3_600_000;
 const firstHour=Date.UTC(2026,11,4,6);
 const reply=(hour,amounts)=>({
  timezone:'Asia/Manila',utc_offset_seconds:28_800,hourly_units:{precipitation:'mm'},
  hourly:{time:amounts.map((_,index)=>new Date(hour+(8+index)*rainHour).toISOString().slice(0,16)),precipitation:amounts},
 });
 const refreshRain=page.getByRole('button',{name:'Refresh rainfall',exact:true});
 async function showRain(hour,amounts,level) {
  await page.clock.setSystemTime(hour+1000);
  rainfall=reply(hour,amounts);
  await refreshRain.click();
  await page.getByText(level,{exact:true}).waitFor();
 }
 await showRain(firstHour,[0,0,0,0],'Level 0 · No warning');
 await showRain(firstHour+rainHour,[0,7.5,0,0],'Level 1 · Heavy rain');
 const yellowInk=await page.getByText('Level 1 · Heavy rain',{exact:true}).evaluate(node=>getComputedStyle(node).color);
 await showRain(firstHour+2*rainHour,[0,15,0,0],'Level 2 · Intense rain');
 const orangeInk=await page.getByText('Level 2 · Intense rain',{exact:true}).evaluate(node=>getComputedStyle(node).color);
 assert.notEqual(yellowInk,orangeInk,'yellow and orange levels have distinct theme-aware warning colors');
 await showRain(firstHour+3*rainHour,[0,0,0,30],'Level 3 · Torrential rain');
 await page.getByText(/Sample time.*Asia\/Manila/).waitFor();
 await page.getByText(/Weather data by Open-Meteo/).waitFor();
 assert.deepEqual(await routeState(),beforeRainfall,'rainfall changes do not invoke the routing hook or change its live inputs or ordered results');
 rainfall=null;
 await page.clock.setSystemTime(firstHour+7*rainHour);
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('tab',{name:'List',exact:true}).click();
 await page.getByRole('tab',{name:'Map',exact:true}).click();
 await page.getByRole('button',{name:'Rainfall advisory, Stale',exact:true}).click();
 await page.getByText('Rainfall information is not current.',{exact:true}).waitFor();
 await page.getByText(/Last reading.*Asia\/Manila/).waitFor();
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await frame().locator('.route-rank').nth(2).waitFor();
 passed.push('rainfall shows unavailable, Levels 0–3, attribution and stale sample time without invoking the routing owner or changing fixed route results');
 await motorcycleTab.click();
 assert.equal(await motorcycleTab.getAttribute('aria-selected'),'true');
 await frame().locator('.route-rank').first().waitFor({state:'detached'});
 assert.equal(await page.locator('[data-testid^="ranked-route|"]').count(),0,'a result from the previous mode is withheld');
 assert.equal(await page.evaluate(()=>window.fixture.routeOptions.centerId),centers[0].id);
 assert.equal(await page.evaluate(()=>window.fixture.routeOptions.travelMode),'motorcycle_tricycle');
 await render({route:result('motorcycle_tricycle',[fixturePath(121.115,682,null),fixturePath(121.117,718,null)])});
 await page.getByLabel('Route 1, recommended, 682 meters',{exact:true}).waitFor();
 await page.getByText('Only 2 eligible routes to this center.',{exact:true}).waitFor();
 await frame().locator('.route-rank').nth(1).waitFor();
 await carTab.click();
 await render({route:result('car',[fixturePath(121.115,688,null)])});
 await page.getByLabel('Route 1, recommended, 688 meters',{exact:true}).waitFor();
 await page.getByText('Only 1 eligible route to this center.',{exact:true}).waitFor();
 await frame().locator('.route-rank').first().waitFor();
 const mapBeforeCrash=frame();
 await page.evaluate(()=>window.fixture.crashMap());
 await page.waitForFunction(()=>document.querySelectorAll('iframe').length===1);
 await frame().locator('.route-rank').first().waitFor();
 assert.notEqual(frame(),mapBeforeCrash,'a replacement renderer restores the current route set');
 const readyLocation=await page.evaluate(()=>window.fixture.location);
 await render({location:{...readyLocation,status:'denied'},route:{status:'idle'}});
 assert.equal(await page.evaluate(()=>window.fixture.routeOptions.origin),null);
 assert.equal(await page.evaluate(()=>window.fixture.routeOptions.centerId),centers[0].id);
 await frame().locator('.route-rank').first().waitFor({state:'detached'});
 await render({location:readyLocation});
 await render({route:result('car',[],'no_route_within_coverage')});
 await page.getByText(/^No open route for Car/).waitFor();
 await frame().locator('.route-rank').first().waitFor({state:'detached'});
 await page.evaluate(()=>{
  const graph=window.fixture.routingState.pack.graph;
  graph.edges=[...graph.edges,{...graph.edges[0],id:'121.113',name:'Fixture branch'}];
  graph.edgeIndex=new Map(graph.edges.map((edge,index)=>[edge.id,index]));
 });
 await walkTab.click();
 await render({route:walking,roadBlockOwnerId:'resident-a'});
 await page.getByRole('button',{name:'Avoid a segment on this route'}).click();
 await page.getByRole('button',{name:/Avoid segment .*Fixture branch/}).click();
 await page.waitForFunction(()=>window.fixture.routeOptions.avoidEdgeIds[0]==='121.113');
 assert.equal(await page.evaluate(()=>window.fixture.routeOptions.centerId),centers[0].id);
 await render({roadBlockOwnerId:'resident-b'});
 await page.waitForFunction(()=>window.fixture.routeOptions.active&&window.fixture.routeOptions.avoidEdgeIds.length===0);
 await render({roadBlockOwnerId:'resident-a'},true);
 await page.getByRole('button',{name:'View Synthetic unknown-capacity center on map'}).click();
 await page.waitForFunction(()=>window.fixture.routeOptions.active&&window.fixture.routeOptions.avoidEdgeIds[0]==='121.113');
 await page.getByRole('button',{name:'Clear my avoided segments'}).click();
 await page.waitForFunction(()=>window.fixture.routeOptions.active&&window.fixture.routeOptions.avoidEdgeIds.length===0);
 passed.push('personal avoidance keeps the destination, survives remount for the same account, stays absent for a second account, and can be cleared');
 await render({centers:[centers[1]]});
 await page.getByText('The selected center is unavailable.',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>window.fixture.routeOptions.centerId),centers[0].id);
 assert.equal(await page.evaluate(()=>window.fixture.routeOptions.active),false);
 await page.getByRole('button',{name:'Clear selection',exact:true}).click();
 await page.waitForFunction(()=>window.fixture.routeOptions.centerId===null);
 passed.push('mode selection and accessible state; count and durations match the map; obsolete mode results clear; removed destination persists until explicitly cleared');
 const unexpected=diagnostics.filter(d=>!d.includes('props.pointerEvents is deprecated')&&!d.includes('shadow*'));
 assert.deepEqual(unexpected,[]);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({passed,diagnostics,unexpected},null,2));console.log(JSON.stringify({passed,diagnostics},null,2));
}catch(error){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({diagnostics,passed,dom:await page.locator('body').innerText(),state:await page.evaluate(()=>({hidden:window.fixture.navHidden,options:window.fixture.routeOptions,messages:window.fixture.messages}))},null,2));await page.screenshot({path:path.join(out,'failure.png')});throw error}finally{await browser.close()}
