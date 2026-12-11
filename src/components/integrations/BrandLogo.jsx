import { BRAND_ASSETS } from '../../data/brands';

export default function BrandLogo({ brand, size = 28, style, className }) {
  const asset = BRAND_ASSETS[brand];
  if (!asset) return null;

  if (asset.type === 'png') {
    return (
      <img
        src={asset.src}
        alt=""
        className={className}
        style={{ width: size, height: size, objectFit: 'contain', ...style }}
      />
    );
  }

  return (
    <span
      className={className}
      style={{ width: size, height: size, display: 'inline-block', ...style }}
      dangerouslySetInnerHTML={{ __html: asset.xml }}
    />
  );
}
