import React from 'react';
// import './image-caption-credit.scss';
import { Imagecaption } from '../../../Molecules/ImageCaption/ImageCaption';

/**
 * Display an image with an optional caption and credit. Supply the URL for the selected size.
 *
 * @param {Object} props
 * @param {string} [props.imagelg] Wide image URL.
 * @param {string} [props.imagemd] Medium image URL.
 * @param {string} [props.imagesm] Portrait image URL.
 * @param {string} props.alt Alternative text, or an empty string for decorative images.
 * @param {React.ReactNode} [props.label] Image credit.
 * @param {React.ReactNode} [props.paragraph] Caption content.
 * @param {'wide'|'medium'|'portrait'} [props.size='wide'] Image layout and source.
 * @param {boolean} [props.caption=true] Show the caption.
 * @param {boolean} [props.credit=true] Show the credit.
 */
export const Images = ({
  imagelg,
  imagemd,
  imagesm,
  alt,
  label,
  paragraph,
  size: sizeProp = 'wide',
  caption = true,
  credit = true,
}) => {
  const sizeModifiers = {
    medium: 'mg-image-figcaption--medium',
    portrait: 'mg-image-figcaption--portrait',
  };
  const size = sizeModifiers[sizeProp] || '';

  const cls = (...classes) =>
    classes.filter(Boolean).length > 0
      ? classes.filter(Boolean).join(' ')
      : null;

  return (
    <figure className={cls('mg-image-figcaption', `${size}`)}>
      <div className="mg-image-figcaption__cart">
        {sizeProp === 'wide' && <img src={imagelg} alt={alt} />}
        {sizeProp === 'medium' && <img src={imagemd} alt={alt} />}
        {sizeProp === 'portrait' && <img src={imagesm} alt={alt} />}
      </div>

      {(caption || credit) && (
        <Imagecaption
          label={label}
          paragraph={paragraph}
          caption={caption}
          credit={credit}
        />
      )}
    </figure>
  );
};
