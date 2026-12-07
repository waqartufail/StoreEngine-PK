import React from "react";
import SafepayEmbedded from "./SafepayEmbedded";
const renderers={safepay:SafepayEmbedded};
export default function EmbeddedGateway(props){
 const Renderer=renderers[props.session?.provider];
 return Renderer?<Renderer {...props}/>:<section role="alert" className="panel">Secure payment component unavailable. Contact the store before paying again.</section>;
}
