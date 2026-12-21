const ws = new (await import("ws")).default((await (await fetch(process.env.M+'/json/list')).json()).find(x=>x.appId.endsWith('paycheckplanner')&&x.title.includes('(Runner 1)')).webSocketDebuggerUrl)
ws.onopen=()=>ws.send(JSON.stringify({id:1,method:'Runtime.enable'}))
ws.onmessage=e=>{if(/(BLOCK|RESUME|RENDER)438/.test(e.data)){const p=JSON.parse(e.data).params; console.log(p.timestamp,...p.args.map(a=>a.value))}}
ws.onclose=e=>{console.error(e.code,e.reason);process.exit()}
setTimeout(()=>process.exit(),240000)
