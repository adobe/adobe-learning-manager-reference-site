/**
Copyright 2021 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import { useState } from 'react';
import { ToastQueue } from '@react-spectrum/toast';
import { GetTranslation } from '../../../utils/translationService';
import { downloadFileInBrowser } from '../../../utils/downloadFile';
import { DOWNLOAD_ICON } from '../../../utils/icons/DownloadIcon';
import { SESSION_ANALYSIS_ARROW_ICON } from '../../../utils/icons/SessionAnalysisArrowIcon';
import { ALMViewAnalysisPopup } from '../ALMViewAnalysisPopup';
import styles from './ALMSessionAnalysisLink.module.css';

const ALMSessionAnalysisLink: React.FC<{
  analysisLaunchUrl?: string;
  analysisDownloadUrl?: string;
  heading: string;
  className?: string;
}> = ({ analysisLaunchUrl, analysisDownloadUrl, heading, className }) => {
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const triggerClickHandler = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Prevents this click from bubbling to an ancestor's own click handler
    // (e.g. PrimeModuleItem's resourceClickHandler, which would otherwise
    // launch the player instead of opening this popup).
    event.stopPropagation();
    if (analysisLaunchUrl) {
      setIsPopupOpen(true);
    } else if (analysisDownloadUrl) {
      try {
        downloadFileInBrowser(analysisDownloadUrl);
      } catch {
        ToastQueue.negative(GetTranslation('alm.overview.sessionAnalysis.downloadError'), {
          timeout: 3000,
        });
      }
    }
  };

  const triggerKeyDownHandler = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    // A keydown bubbles independently of the click the browser later synthesizes for
    // Enter/Space on a native button — without this, the keydown alone reaches
    // PrimeModuleItem's ancestor keyDownHandler and launches the player before the
    // resulting click (and its own stopPropagation, above) ever fires.
    event.stopPropagation();
  };

  const popupCloseHandler = () => {
    setIsPopupOpen(false);
  };

  if (!analysisLaunchUrl && !analysisDownloadUrl) {
    return null;
  }

  return (
    <>
      <button
        className={`${styles.sessionAnalysisLink} ${className ?? ''}`}
        aria-haspopup={analysisLaunchUrl ? 'dialog' : undefined}
        onClick={triggerClickHandler}
        onKeyDown={triggerKeyDownHandler}
      >
        {GetTranslation(
          analysisLaunchUrl ? 'alm.session.analysis' : 'alm.overview.sessionAnalysis.download',
          true
        )}
        <SESSION_ANALYSIS_ARROW_ICON className={styles.sessionAnalysisIcon} aria-hidden="true" />
      </button>
      {analysisLaunchUrl && (
        <ALMViewAnalysisPopup
          isOpen={isPopupOpen}
          onClose={popupCloseHandler}
          url={analysisLaunchUrl}
          analysisDownloadUrl={analysisDownloadUrl}
          heading={heading}
        />
      )}
    </>
  );
};

export default ALMSessionAnalysisLink;
