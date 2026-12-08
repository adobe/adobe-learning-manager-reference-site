/*
Copyright 2021 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import React, { useState, useEffect } from 'react';

import { EMPTY_STAR_SVG } from '../../utils/icons/EmptyStarSvg';
import { FULL_STAR_SVG } from '../../utils/icons/FullStarSvg';
import { HALF_STAR_SVG } from '../../utils/icons/HalfStarSvg';
import { AVG_RATING_STAR } from '../../utils/icons/AvgRatingStar';
import styles from './ALMStarRating.module.css';
import { GetTranslation } from '../../utils/translationService';
import { useIntl } from 'react-intl';

interface ratingProps {
  avgRating?: number;
  ratingGiven?: number;
  ratingsCount?: number;
  submitRating?: any;
}

const ALMRatingsComponent = (props: ratingProps) => {
  const { formatMessage } = useIntl();

  const { avgRating, ratingsCount, ratingGiven = -1, submitRating = () => {} } = props;
  const initialRating = ratingGiven ? ratingGiven : 0;

  const [hover, setHover] = useState(initialRating);
  const [editStars, setEditStars] = useState(true);

  const [numFullStars, setNumFullStars] = useState(0);
  const [numHalfStars, setNumHalfStars] = useState(0);
  const [numEmptyStars, setNumEmptyStars] = useState(5);

  const [template, setTemplate] = useState<any[]>([]);

  useEffect(() => {
    if (ratingGiven !== -1) {
      submitRating(ratingGiven);
    }

    if (avgRating === 0 || avgRating) {
      setEditStars(false);

      if (avgRating !== 0) {
        let flagHalfStar = false;

        submitRating(avgRating);
        setNumFullStars(Math.floor(avgRating));

        const decimalRating = avgRating - Math.floor(avgRating);
        if (decimalRating > 0.8) {
          setNumFullStars(Math.floor(avgRating) + 1);
        } else if (decimalRating > 0.2) {
          setNumHalfStars(1);
          flagHalfStar = true;
        }
        let halfStar = flagHalfStar ? 1 : 0;
        setNumEmptyStars(numEmptyStars - Math.floor(avgRating) - halfStar);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avgRating, ratingGiven]);

  useEffect(() => {
    const template = [];
    let nFullStars = numFullStars;
    let nHalfStars = numHalfStars;
    let nEmptyStars = numEmptyStars;

    while (nFullStars > 0) {
      nFullStars--;
      template.push(<FULL_STAR_SVG />);
    }

    while (nHalfStars > 0) {
      nHalfStars--;
      template.push(<HALF_STAR_SVG />);
    }

    while (nEmptyStars > 0) {
      nEmptyStars--;
      template.push(<EMPTY_STAR_SVG />);
    }
    setTemplate(template);
  }, [numFullStars, numHalfStars, numEmptyStars]);

  const avgRatingStars = () => {
    if (avgRating !== undefined && avgRating !== null) {
      return (
        <div className={styles.starRating}>
          {<AVG_RATING_STAR />}
          <span className={styles.averageRatingCount}>
            {avgRating}/{5}
          </span>
        </div>
      );
    }
  };

  const avgRatingRender = () => {
    return (
      // <div
      //   title={formatMessage(
      //     { id: "alm.text.avgRatingLabel" },
      //     {
      //       averageRating: avgRating,
      //       ratingsCount: ratingsCount,
      //     }
      //   )}
      //   role="img"
      //   className={styles.overviewAvgRating}
      //   aria-label={formatMessage(
      //     { id: "alm.text.avgRatingLabel" },
      //     {
      //       averageRating: avgRating,
      //       ratingsCount: ratingsCount,
      //     }
      //   )}
      // >
      <div className={styles.starRating} aria-hidden="true">
        {avgRatingStars()}
      </div>
      // </div>
    );
  };

  const noRating = () => {
    return (
      <div className={styles.noRating}>
        {formatMessage({
          id: 'alm.catalog.card.noRating',
        })}
      </div>
    );
  };

  const displayRating = () => {
    if (avgRating === 0) {
      return noRating();
    }
    if (avgRating) {
      return avgRatingRender();
    }
    if (!avgRating && ratingGiven === -1) {
      return <></>;
    }
    if (editStars) {
      return [...Array(5)].map((star, i) => {
        const index = i + 1;
        const isChecked = ratingGiven == index;
        return (
          <span key={index}>
            <input
              onChange={() => {
                setHover(index);
                submitRating(index);
              }}
              className={styles.starInputHidden}
              type="radio"
              name="rating"
              value={index}
              checked={isChecked}
              id={`rating${index}`}
              aria-label={`${index} ${GetTranslation('text.star')}`}
            />
            <label
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover(ratingGiven)}
              className={styles.givenRatingStars}
              htmlFor={`rating${index}`}
            >
              {index <= hover ? <FULL_STAR_SVG /> : <EMPTY_STAR_SVG />}
            </label>
          </span>
        );
      });
    }
  };

  return <div className={styles.starRadioGroup}>{displayRating()}</div>;
};

export default ALMRatingsComponent;
