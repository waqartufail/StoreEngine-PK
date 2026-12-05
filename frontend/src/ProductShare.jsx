import {readDesign} from "./storeDesign";
import { Link2, Check } from "lucide-react";
import React, { useRef, useState } from "react";
import paths from "./socialIcons.json";
import { link } from "./navigation";
import { readSharePlatforms, sharePlatforms, shareProductUrl } from "./shareConfig.js";

export default function ProductShare({ home, slug, product, t = x => x }) {
  const [file, setFile] = useState(null), [message, say] = useState(""), [loading, setLoading] = useState(false);
  const dialog = useRef(null), copyBox = useRef(null), attempt = useRef(0);
  const design=readDesign(home?.layout);
  const preview=Boolean(window.NW_LOCAL?.preview);
  if(home?.productShareEnabled!=="on"||design.sharePosition==="hidden")return null;
  const platforms = readSharePlatforms(home.productSharePlatforms);
  if ((!platforms.length&&design.shareCopy==="off") || (!preview&&!/^https?:$/.test(location.protocol))) return null;
  const url = preview?"https://preview.invalid/products/"+product.id:shareProductUrl(new URL(link("/store/" + slug + "/products/" + product.id), location.href).href, slug, product.id, Boolean(window.NW_LOCAL));
  const photo = [product.imageUrl, ...(product.gallery || [])].find(src =>
    typeof src === "string" && (/^https:\/\//i.test(src) || /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/]+=*$/i.test(src))
  ) || "";
  const caption = product.name + "\n" + url;
  const external = {
    facebook: "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url),
    whatsapp: "https://wa.me/?text=" + encodeURIComponent(caption),
  };
  async function instagram() {
    if(preview)return;
    const id = ++attempt.current;
    setFile(null); say(""); setLoading(Boolean(photo));
    dialog.current.showModal();
    try {
      if (!photo) return;
      const response = await fetch(photo, { credentials: "omit", referrerPolicy: "no-referrer" });
      if (!response.ok) throw Error("Photo unavailable");
      const blob = await response.blob();
      if (!/^image\/(png|jpeg|webp|gif)$/.test(blob.type) || blob.size > 15 * 1024 * 1024) throw Error("Photo unsupported");
      const ext = blob.type.split("/")[1] === "jpeg" ? "jpg" : blob.type.split("/")[1];
      if (id === attempt.current) setFile(new File([blob], "product-" + product.id + "." + ext, {type:blob.type}));
    } catch {
      if (id === attempt.current) say(t("Photo sharing unavailable for this image. Copy the product link instead."));
    } finally {
      if (id === attempt.current) setLoading(false);
    }
  }
  async function copy() {
    if(preview)return;
    try { await navigator.clipboard.writeText(url); say(t("Product link copied.")); }
    catch { const field=document.createElement("textarea");field.value=url;field.style.cssText="position:fixed;left:-9999px;top:0";document.body.appendChild(field);field.select();try{if(!document.execCommand("copy"))throw Error("Copy unavailable");say(t("Product link copied."));}catch{say(t("Copy unavailable in this browser."));}finally{field.remove();} }
  }
  async function sharePhoto() {
    try {
      if (!navigator.share) { await copy(); return; }
      const payload = { title: product.name, text: product.name, url };
      if (file && navigator.canShare?.({files:[file], ...payload})) {
        await navigator.share({files:[file], ...payload});
      } else if (file && navigator.canShare?.({files:[file]})) {
        await navigator.share({files:[file]});
      } else {
        await navigator.share(payload);
      }
      say(t("Use the Instagram app to finish sharing; paste the product link if needed."));
    } catch(e) { if (e.name !== "AbortError") say(t("Sharing unavailable. Copy the link and open Instagram.")); }
  }
  function icon(id) { return <svg aria-hidden="true" viewBox="0 0 24 24"><path d={paths[id]} /></svg>; }
  return (
    <div className="productShare" data-style={design.shareStyle} data-shape={design.shareShape} data-color={design.shareColor} data-size={design.shareSize} data-position={design.sharePosition} aria-label={t("Share product")}>
      {design.shareCopy!=="off"&&<button type="button" className="productShareIcon bzCopyLink" title={t("Copy link")} aria-label={t("Copy link")} onClick={copy}>{message===t("Product link copied.")?<Check size={18}/>:<Link2 size={18}/>}</button>}
      {message&&<small className="bzShareStatus" role="status">{message}</small>}
      {platforms.map(id => {
        const name = sharePlatforms.find(x=>x.id===id).label;
        return id === "instagram" ? (
          <button key={id} type="button" className="productShareIcon" data-platform={id} title={t("Share on") + " " + name} aria-label={t("Share on") + " " + name} onClick={instagram}>{icon(id)}</button>
        ) : (
          <a key={id} className="productShareIcon" data-platform={id} href={preview?undefined:external[id]} onClick={preview?e=>e.preventDefault():undefined} target="_blank" rel="noopener noreferrer" title={t("Share on") + " " + name} aria-label={t("Share on") + " " + name}>{icon(id)}</a>
        );
      })}
      {platforms.includes("instagram") && <dialog ref={dialog} className="instagramShareDialog" onClose={()=>{attempt.current++;setFile(null);setLoading(false);}}>
        <h3>{t("Share on Instagram")}</h3>
        {photo && <img src={photo} alt={product.name} referrerPolicy="no-referrer" />}
        <p>{t("Copy the product link. On compatible phones choose Instagram in the share menu, then finish the post or message yourself.")}</p>
        <input ref={copyBox} readOnly value={url} aria-label={t("Product link")} onFocus={e=>e.target.select()} />
        <button type="button" className="secondary" onClick={copy}>{t("Copy link")}</button>
        <button type="button" className="cta" disabled={loading} onClick={sharePhoto}>{t(loading ? "Preparing photo…" : "Share using device")}</button>
        {photo && (photo.startsWith("data:") ? <a href={photo} download={"product-" + product.id + "." + (photo.match(/^data:image\/([^;]+)/)?.[1] || "jpg")}>{t("Save product photo")}</a> : <a href={photo} target="_blank" rel="noopener noreferrer">{t("Open product photo")}</a>)}
        <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">{t("Open Instagram")}</a>
        <button type="button" className="secondary" onClick={()=>dialog.current.close()}>{t("Close")}</button>
        {message && <p role="status">{message}</p>}
      </dialog>}
    </div>
  );
}
