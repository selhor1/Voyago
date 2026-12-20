export default function StayImage({ src, alt, className }) {
  return (
    <img
      src={src || "/fallback.svg"}
      alt={alt}
      className={className}
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = "/fallback.svg";
      }}
    />
  );
}
