/*
Copyright 2025 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import React from 'react';
import { CROSS_ICON } from '../../../utils/icons/CrossIcon';
import { DOWNLOAD_ICON_WITHOUT_CIRCLE } from '../../../utils/icons/DownloadIconWithoutCircle';
import { GetTranslation, GetTranslationsReplaced } from '../../../utils/translationService';
import { ALMDialog } from '../../ALMDialog';
import styles from './PrimeEvaluationResultDialog.module.css';

/** Splits a translated template like "${name} on ${date}" into its literal text and
 *  ${token} placeholders — the same ${...} style GetTranslationsReplaced/
 *  interpolateTemplateAndMap use elsewhere, so every placeholder-bearing key in this
 *  file shares one style instead of mixing {token} and ${token} across neighboring
 *  translation keys (a trap for translators/authors). Swaps each placeholder for the
 *  matching React node in `parts`. Lets a single translation control word order for
 *  the whole sentence (instead of concatenating separately-translated fragments,
 *  which breaks for languages with a different word order) while still letting
 *  specific values keep their own styling — unlike interpolating values into an HTML
 *  string, this never runs the template through dangerouslySetInnerHTML, so
 *  backend-supplied values in `parts` can't inject markup via the translation. */
const renderTranslatedTemplate = (template: string, parts: Record<string, React.ReactNode>) => {
  const tokenPattern = /\$\{(\w+)\}/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(template))) {
    if (match.index > lastIndex) {
      nodes.push(
        <span className={styles.metaMuted} key={`text-${lastIndex}`}>
          {template.slice(lastIndex, match.index)}
        </span>
      );
    }
    nodes.push(<React.Fragment key={match[1]}>{parts[match[1]]}</React.Fragment>);
    lastIndex = tokenPattern.lastIndex;
  }
  if (lastIndex < template.length) {
    nodes.push(
      <span className={styles.metaMuted} key={`text-${lastIndex}`}>
        {template.slice(lastIndex)}
      </span>
    );
  }
  return nodes;
};

export interface PrimeEvaluationParameter {
  question: string;
  answer: string;
  /** Reviewer's per-parameter comment (option-based rubric). */
  comments?: string;
  /** Reviewer's per-parameter remark (descriptive rubric). */
  remarks?: string;
}

/** View-model consumed by this dialog — distinct from the API's `PrimeEvaluationResult`
 *  in PrimeModels.ts (imported by PrimeModuleItem as `PrimeEvaluationResultData`). */
export interface EvaluationResultViewModel {
  submittedBy: string;
  submittedOn: string;
  evaluatedOn: string;
  parameters: PrimeEvaluationParameter[];
  additionalRemarks?: string;
  // Only true for an APPROVED, rubric-graded outcome — comments-only outcomes show
  // approval inline on the module row instead (per Figma).
  reviewerApprovalEnabled: boolean;
  /** Author "Scoring" toggle — gates the submission score. */
  scoringEnabled: boolean;
  /** Achieved score (highestScore, not per-attempt) — rendered as achievedScore/maxScore. */
  achievedScore?: number;
  maxScore?: number;
  submissionUrl?: string;
}

const PrimeEvaluationResultDialog: React.FC<{
  /** Omitted while loading or on error — see isLoading/errorMessage below. */
  result?: EvaluationResultViewModel;
  /** True while the result is still being fetched. */
  isLoading?: boolean;
  /** Pre-translated message to show instead of the result — e.g. "not yet evaluated"
   *  or a generic fetch-failure message. Ignored once `result` is present. */
  errorMessage?: string;
  onClose: () => void;
  onDownload: () => void;
}> = ({ result, isLoading, errorMessage, onClose, onDownload }) => {
  const renderField = (label: string, value: string) => (
    <>
      <div className={styles.fieldLabel}>{label}</div>
      <div className={styles.fieldValue}>{value}</div>
    </>
  );

  return (
    <ALMDialog
      isOpen
      onClose={onClose}
      unstyled
      overlayClassName={styles.overlay}
      className={styles.dialog}
      ariaLabel={GetTranslation('alm.overview.team.evaluationResult', true)}
      automationId="evaluation-result-dialog"
    >
      {/* Bottom-sheet drag handle — mobile only (hidden on desktop/tablet via CSS). */}
      <div className={styles.handle} aria-hidden="true" />
      <div className={styles.header}>
        <span className={styles.title}>
          {GetTranslation('alm.overview.team.evaluationResult', true)}
        </span>
        <button
          className={styles.close}
          aria-label={GetTranslation('alm.overview.cancel', true)}
          data-automationid="evaluation-result-close"
          onClick={onClose}
        >
          <CROSS_ICON />
        </button>
      </div>
      {/* Replaces .header's border-bottom on mobile so the line can bleed edge-to-edge
            without stretching the title/close row itself. */}
      <hr className={styles.headerDivider} />

      {!result ? (
        // Loading/error content stays inside this same persistent dialog element —
        // rendering it via a different component (or a differently-shelled dialog)
        // while the fetch is pending, then swapping to this one once it resolves,
        // hands the focus trap off mid-flight and drops it in the wrong order.
        // aria-live="polite" so screen readers announce the Loading -> result/error
        // text swap even though focus is already inside the dialog and doesn't move.
        <div
          className={styles.body}
          data-automationid="evaluation-result-loading-or-error"
          aria-live="polite"
        >
          {isLoading ? GetTranslation('alm.loading.label', true) : errorMessage}
        </div>
      ) : (
        <>
          <div className={styles.meta}>
            <div className={styles.metaInfo}>
              <div className={styles.metaBlock}>
                <div className={styles.fieldLabel}>
                  {GetTranslation('alm.overview.team.submittedBy')}
                </div>
                <div className={styles.metaValue}>
                  {renderTranslatedTemplate(GetTranslation('alm.overview.team.submittedByOn'), {
                    name: <span className={styles.metaStrong}>{result.submittedBy}</span>,
                    date: <span className={styles.metaStrong}>{result.submittedOn}</span>,
                  })}
                </div>
              </div>
              <div className={styles.metaBlock}>
                <div className={styles.fieldLabel}>
                  {GetTranslation('alm.overview.team.evaluatedOn')}
                </div>
                <div className={styles.metaValue}>
                  <span className={styles.metaStrong}>{result.evaluatedOn}</span>
                </div>
              </div>
            </div>
            {result.submissionUrl && (
              <button
                className={styles.downloadButton}
                data-automationid="evaluation-result-download"
                onClick={onDownload}
              >
                <DOWNLOAD_ICON_WITHOUT_CIRCLE />
                <span>{GetTranslation('alm.overview.team.downloadSubmission', true)}</span>
              </button>
            )}
          </div>
          {/* Between the Download button and "Evaluation parameters" — mobile only. */}
          <hr className={styles.metaDivider} />

          <div className={styles.body}>
            {result.parameters.length > 0 && (
              <div className={styles.paramsSection}>
                <div className={styles.sectionHeading}>
                  {GetTranslation('alm.overview.team.evaluationParameters')}
                </div>
                {result.parameters.map((param, index) => (
                  <div className={styles.parameter} key={index}>
                    {renderField(
                      GetTranslationsReplaced('alm.overview.team.questionNumber', {
                        number: index + 1,
                      }),
                      param.question
                    )}
                    {renderField(GetTranslation('alm.overview.team.answer'), param.answer)}
                    {param.comments &&
                      renderField(GetTranslation('alm.overview.team.comments'), param.comments)}
                    {param.remarks &&
                      renderField(GetTranslation('alm.overview.team.remarks'), param.remarks)}
                    <div className={styles.paramDivider} />
                  </div>
                ))}
              </div>
            )}
            {/* Show remarks whenever there are comments, or always in comments-only
                  mode (no rubric) — with a placeholder when the instructor left none. */}
            {(result.additionalRemarks || result.parameters.length === 0) && (
              <div className={styles.additionalRemarks}>
                <div className={styles.sectionHeading}>
                  {GetTranslation('alm.overview.team.additionalRemarks')}
                </div>
                {result.additionalRemarks ? (
                  <div className={styles.fieldValue}>{result.additionalRemarks}</div>
                ) : (
                  <div className={styles.noCommentsPlaceholder}>
                    {GetTranslation('alm.overview.team.noComments', true)}
                  </div>
                )}
              </div>
            )}
          </div>

          {(result.reviewerApprovalEnabled ||
            (result.scoringEnabled && result.achievedScore != null && result.maxScore != null)) && (
            <>
              {/* Replaces .footer's border-top on mobile (see headerDivider comment above). */}
              <hr className={styles.footerDivider} />
              <div className={styles.footer}>
                {result.reviewerApprovalEnabled && (
                  <span className={styles.approvedPill}>
                    {GetTranslation('alm.overview.team.submissionApproved', true)}
                  </span>
                )}
                {result.scoringEnabled &&
                  result.achievedScore != null &&
                  result.maxScore != null && (
                    <span className={styles.score}>
                      {GetTranslationsReplaced('alm.overview.team.submissionScoreValue', {
                        score: result.achievedScore,
                        maxScore: result.maxScore,
                      })}
                    </span>
                  )}
              </div>
            </>
          )}
        </>
      )}
    </ALMDialog>
  );
};

export default PrimeEvaluationResultDialog;
