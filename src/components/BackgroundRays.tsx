"use client";

import dynamic from "next/dynamic";

const LightRays = dynamic(() => import("@/components/LightRays"), {
    ssr: false,
});

export default function BackgroundRays() {
    return (
        <div
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 0,
                pointerEvents: "none",
                opacity: 0.28,
            }}
        >
            <LightRays
                raysOrigin="top-center"
                raysColor="#0f766e"
                raysSpeed={1.35}
                lightSpread={0.62}
                rayLength={3}
                followMouse={true}
                mouseInfluence={0.14}
                noiseAmount={0.03}
                distortion={0.06}
                pulsating={true}
                fadeDistance={1.45}
                saturation={1}
            />
        </div>
    );
}
