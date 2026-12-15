import React, { useEffect, useState } from "react";
import { logo } from "./navigation";
export default function StoreBanner({ brand, t }) {
  const experience = brand.homepage?.templateExperience || {};
  const photo=brand.homepage?.templatePhoto,templateActive=Boolean(photo&&photo.hero===brand.banner);
  const fallbackSlides = experience.style === "slider" ? [
    { title: brand.name, subtitle: "Discover the collection" },
    { title: "Made for your next favorite find", subtitle: "Explore new arrivals" },
    { title: "A fresh way to shop", subtitle: "Find your style" },
  ] : [];
  const [mobile,setMobile]=useState(()=>typeof matchMedia==="function"&&matchMedia("(max-width: 700px)").matches);
  useEffect(()=>{const mq=matchMedia("(max-width: 700px)");const change=()=>setMobile(mq.matches);mq.addEventListener("change",change);return()=>mq.removeEventListener("change",change);},[]);
  const mobileSlides=brand.homepage?.advancedStore?.banners?.mobile||[];
  const slides = mobile&&mobileSlides.length?mobileSlides:[
    ...new Set(
      [brand.promoVideo, brand.banner, ...(brand.bannerSlides || [])].filter(
        Boolean,
      ),
    ),
  ];
  const [index, change] = useState(0),
    [broken, mark] = useState([]);
  const visible = slides.filter((s) => !broken.includes(s)),
    count = visible.length;
  const total = count || (templateActive&&photo.fallback?1:fallbackSlides.length);
  const pos = total ? index % total : 0,
    src = visible[pos] || (templateActive&&!broken.includes(photo.fallback)?photo.fallback:"");
  const seconds = Math.min(
    30,
    Math.max(2, Number(brand.homepage?.slideSeconds) || 5),
  );
  const [hovered,setHovered]=useState(false);
  const [focused,setFocused]=useState(false);
  useEffect(() => {
    if (total < 2 || hovered || focused) return;
    const timer = setTimeout(() => change(pos + 1), seconds * 1000);
    return () => clearTimeout(timer);
  }, [pos, total, seconds, src, hovered, focused]);
  const fail = () => mark((list) => [...list, src]);
  return (
    <div className="bannerStage" onPointerEnter={e=>{if(e.pointerType==="mouse")setHovered(true)}} onPointerLeave={()=>setHovered(false)}
      onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}>
      {src && src === brand.promoVideo ? (
        <video
          key={src}
          src={src}
          autoPlay
          muted
          playsInline
          loop
          disablePictureInPicture
          disableRemotePlayback
          poster={brand.banner || brand.logo || logo}
          aria-label={brand.name + " promotion"}
          onError={fail}
        />
      ) : src ? (
        <img src={src} onError={fail} style={templateActive?{objectPosition:photo.position}:undefined} alt={brand.name + " store banner"} />
      ) : fallbackSlides.length ? (
        <div className="templateGradientSlide" data-slide={pos % fallbackSlides.length}>
          <span className="templateGradientOrb" aria-hidden="true" />
          <strong>{fallbackSlides[pos % fallbackSlides.length].title}</strong>
          <small>{fallbackSlides[pos % fallbackSlides.length].subtitle}</small>
        </div>
      ) : (
        <img className="heroLogo" src={brand.logo || logo} alt={brand.name} />
      )}
      {total > 1 && (
        <div className="bannerControls">
          <button
            type="button"
            aria-label={t("Previous banner")}
            onClick={() => change((pos - 1 + total) % total)}
          >
            ‹
          </button>
          <span>
            {pos + 1} / {total}
          </span>
          <button
            type="button"
            aria-label={t("Next banner")}
            onClick={() => change((pos + 1) % total)}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}