import React from "react";
export const connectionStatus=({loaded=false,configured=false,verified=false,reconnect=false,error=false}={})=>error?"error":!loaded?"loading":reconnect?"reconnect":verified?"connected":configured?"configured":"unconfigured";
const labels={error:"Connection Error",loading:"Checking…",reconnect:"Reconnect Required",connected:"Connected",configured:"Configured",unconfigured:"Not Configured"};
export default function ConnectionStatus(props){const status=connectionStatus(props);return <span className="bzIntegrationStatus" data-status={status} role="status" title={props.settingsUnknown?"Configuration not verified; refresh to check saved settings.":undefined}>{labels[status]}</span>;}
export function integrationLoadError(e){return /^(Unavailable\.?|Record unavailable\.?|Page unavailable\.?)$/i.test(e?.message||"")?"Connection Error — API endpoint not responding. Refresh or contact platform support.":e?.message||"Connection Error";}
