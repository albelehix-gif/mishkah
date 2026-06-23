import { useEffect, useState } from "react";

type Props = {
  src: string;
  className?: string;
  loop?: boolean;
  autoplay?: boolean;
};

// SSR-safe wrapper around DotLottieReact (lottie needs window/canvas).
export function LottiePlayer({ src, className, loop = true, autoplay = true }: Props) {
  const [Comp, setComp] = useState<null | React.ComponentType<any>>(null);

  useEffect(() => {
    let mounted = true;
    import("@lottiefiles/dotlottie-react").then((m) => {
      if (mounted) setComp(() => m.DotLottieReact);
    });
    return () => { mounted = false; };
  }, []);

  if (!Comp) return <div className={className} aria-hidden />;
  return (
    <div className={className}>
      <Comp src={src} loop={loop} autoplay={autoplay} />
    </div>
  );
}