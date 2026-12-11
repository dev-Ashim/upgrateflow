import BrandLogo from './BrandLogo';

export default function PlatformIcon({ platform, size = 40, bare = false }) {
  return (
    <div className={`platform-icon ${bare ? 'bare' : ''}`} style={{ width: size, height: size }}>
      <BrandLogo brand={platform} size={size} />
    </div>
  );
}
