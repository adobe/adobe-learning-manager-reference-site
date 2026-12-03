/**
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
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import PrimeEvaluationResultDialog, {
  EvaluationResultViewModel,
} from '@components/TrainingOverview/PrimeEvaluationResultDialog/PrimeEvaluationResultDialog';

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) =>
    key === 'alm.overview.team.submittedByOn' ? '${name} on ${date}' : key,
  GetTranslationsReplaced: (key: string, params: Record<string, string | number>) => {
    const paramStr = Object.entries(params)
      .map(([k, v]) => `${k}:${v}`)
      .join(',');
    return paramStr ? `${key}[${paramStr}]` : key;
  },
}));

// PrimeEvaluationResultDialog had no spec of its own before this file — it was only
// exercised indirectly via PrimeModuleItem.spec.tsx.
describe('PrimeEvaluationResultDialog', () => {
  const baseResult: EvaluationResultViewModel = {
    submittedBy: 'Jane Doe',
    submittedOn: '2023-11-14',
    evaluatedOn: '2023-11-16',
    parameters: [],
    reviewerApprovalEnabled: false,
    scoringEnabled: false,
  };

  it('rendered_showsSubmittedByOnDateAndEvaluatedOn', () => {
    render(
      <PrimeEvaluationResultDialog result={baseResult} onClose={jest.fn()} onDownload={jest.fn()} />
    );

    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('2023-11-14')).toBeInTheDocument();
    expect(screen.getByText('2023-11-16')).toBeInTheDocument();
    // The " on " separator comes from the translated template itself (not a hardcoded
    // string in the component), so this also proves the {name}/{date} tokens were
    // substituted rather than left as literal placeholder text.
    expect(screen.getByText('on')).toBeInTheDocument();
  });

  it('isLoadingTrue_showsLoadingTextInLiveRegion', () => {
    // aria-live="polite" lets a screen reader announce the Loading -> result/error
    // swap even though focus stays inside the already-open dialog throughout.
    render(
      <PrimeEvaluationResultDialog result={undefined} isLoading onClose={jest.fn()} onDownload={jest.fn()} />
    );

    const loadingEl = document.querySelector(
      '[data-automationid="evaluation-result-loading-or-error"]'
    );
    expect(loadingEl?.textContent).toBe('alm.loading.label');
    expect(loadingEl).toHaveAttribute('aria-live', 'polite');
  });

  it('isLoadingFalseWithErrorMessage_showsErrorTextInSameLiveRegion', () => {
    render(
      <PrimeEvaluationResultDialog
        result={undefined}
        isLoading={false}
        errorMessage="alm.error.message"
        onClose={jest.fn()}
        onDownload={jest.fn()}
      />
    );

    const errorEl = document.querySelector(
      '[data-automationid="evaluation-result-loading-or-error"]'
    );
    expect(errorEl?.textContent).toBe('alm.error.message');
    expect(errorEl).toHaveAttribute('aria-live', 'polite');
  });

  it('closeButtonClicked_callsOnClose', () => {
    const onClose = jest.fn();
    render(<PrimeEvaluationResultDialog result={baseResult} onClose={onClose} onDownload={jest.fn()} />);

    userEvent.click(document.querySelector('[data-automationid="evaluation-result-close"]')!);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closedByUnmounting_restoresFocusToPreviouslyFocusedTrigger', () => {
    // This dialog always renders with useFocusTrap's isOpen: true and is closed by
    // removing it from the tree (not by toggling isOpen) — this only restores focus
    // correctly via useFocusTrap's unmount-only restore effect.
    const trigger = document.createElement('button');
    trigger.textContent = 'View evaluation result';
    document.body.appendChild(trigger);
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    const { unmount } = render(
      <PrimeEvaluationResultDialog result={baseResult} onClose={jest.fn()} onDownload={jest.fn()} />
    );
    expect(document.activeElement).not.toBe(trigger);

    act(() => {
      unmount();
    });

    expect(document.activeElement).toBe(trigger);
    document.body.removeChild(trigger);
  });

  it('overlayClicked_callsOnClose_dialogClickDoesNot', () => {
    const onClose = jest.fn();
    render(<PrimeEvaluationResultDialog result={baseResult} onClose={onClose} onDownload={jest.fn()} />);

    userEvent.click(document.querySelector('[role="dialog"]')!);
    expect(onClose).not.toHaveBeenCalled();

    userEvent.click(document.querySelector('[data-automationid="evaluation-result-dialog"]')!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('escapeKeyPressed_callsOnClose', () => {
    const onClose = jest.fn();
    render(<PrimeEvaluationResultDialog result={baseResult} onClose={onClose} onDownload={jest.fn()} />);

    fireEvent.keyDown(document.querySelector('[role="dialog"]')!, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('submissionUrlEmpty_hidesDownloadButton', () => {
    render(
      <PrimeEvaluationResultDialog result={baseResult} onClose={jest.fn()} onDownload={jest.fn()} />
    );

    expect(
      document.querySelector('[data-automationid="evaluation-result-download"]')
    ).not.toBeInTheDocument();
  });

  it('submissionUrlPresent_showsDownloadButton_clickCallsOnDownload', () => {
    const onDownload = jest.fn();
    render(
      <PrimeEvaluationResultDialog
        result={{ ...baseResult, submissionUrl: 'https://example.com/report.pdf' }}
        onClose={jest.fn()}
        onDownload={onDownload}
      />
    );

    const downloadButton = document.querySelector(
      '[data-automationid="evaluation-result-download"]'
    )!;
    expect(downloadButton).toBeInTheDocument();

    userEvent.click(downloadButton);
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('parametersPresent_rendersQuestionAnswerAndOptionBasedComments', () => {
    render(
      <PrimeEvaluationResultDialog
        result={{
          ...baseResult,
          parameters: [
            { question: 'Was the code readable?', answer: 'Yes', comments: 'Nice formatting' },
          ],
        }}
        onClose={jest.fn()}
        onDownload={jest.fn()}
      />
    );

    expect(screen.getByText('alm.overview.team.questionNumber[number:1]')).toBeInTheDocument();
    expect(screen.getByText('Was the code readable?')).toBeInTheDocument();
    expect(screen.getByText('Yes')).toBeInTheDocument();
    expect(screen.getByText('Nice formatting')).toBeInTheDocument();
  });

  it('parametersPresent_rendersFreeTextRemarksNotComments', () => {
    render(
      <PrimeEvaluationResultDialog
        result={{
          ...baseResult,
          parameters: [{ question: 'Describe your approach', answer: 'Iterative', remarks: 'Good' }],
        }}
        onClose={jest.fn()}
        onDownload={jest.fn()}
      />
    );

    expect(screen.getByText('Good')).toBeInTheDocument();
    expect(screen.queryByText('alm.overview.team.comments')).not.toBeInTheDocument();
  });

  it('additionalRemarksPresent_showsRealRemarksNotPlaceholder', () => {
    render(
      <PrimeEvaluationResultDialog
        result={{ ...baseResult, additionalRemarks: 'Great job overall' }}
        onClose={jest.fn()}
        onDownload={jest.fn()}
      />
    );

    expect(screen.getByText('Great job overall')).toBeInTheDocument();
    expect(screen.queryByText('alm.overview.team.noComments')).not.toBeInTheDocument();
  });

  it('parametersEmptyAndNoRemarks_showsNoCommentsPlaceholder', () => {
    render(
      <PrimeEvaluationResultDialog result={baseResult} onClose={jest.fn()} onDownload={jest.fn()} />
    );

    expect(screen.getByText('alm.overview.team.noComments')).toBeInTheDocument();
  });

  it('reviewerApprovalEnabled_showsApprovedPill', () => {
    render(
      <PrimeEvaluationResultDialog
        result={{ ...baseResult, reviewerApprovalEnabled: true }}
        onClose={jest.fn()}
        onDownload={jest.fn()}
      />
    );

    expect(screen.getByText('alm.overview.team.submissionApproved')).toBeInTheDocument();
  });

  it('reviewerApprovalDisabledAndScoringDisabled_hidesFooterEntirely', () => {
    render(
      <PrimeEvaluationResultDialog result={baseResult} onClose={jest.fn()} onDownload={jest.fn()} />
    );

    expect(screen.queryByText('alm.overview.team.submissionApproved')).not.toBeInTheDocument();
    expect(screen.queryByText(/alm.overview.team.submissionScoreValue/)).not.toBeInTheDocument();
  });

  it('scoringEnabledWithScoreAndMaxScore_showsScoreOverMaxScoreFraction', () => {
    render(
      <PrimeEvaluationResultDialog
        result={{ ...baseResult, scoringEnabled: true, achievedScore: 88, maxScore: 100 }}
        onClose={jest.fn()}
        onDownload={jest.fn()}
      />
    );

    expect(
      screen.getByText('alm.overview.team.submissionScoreValue[score:88,maxScore:100]')
    ).toBeInTheDocument();
  });

  it('scoringEnabledButScoreUndefined_hidesScoreLine', () => {
    render(
      <PrimeEvaluationResultDialog
        result={{ ...baseResult, scoringEnabled: true, achievedScore: undefined, maxScore: 100 }}
        onClose={jest.fn()}
        onDownload={jest.fn()}
      />
    );

    expect(screen.queryByText(/alm.overview.team.submissionScoreValue/)).not.toBeInTheDocument();
  });

  it('scoringEnabledButMaxScoreUndefined_hidesScoreLine', () => {
    // A bare maxScore-less score would render a misleadingly incomplete fraction
    // (e.g. just "88/"), so both values are required before showing the line at all.
    render(
      <PrimeEvaluationResultDialog
        result={{ ...baseResult, scoringEnabled: true, achievedScore: 88, maxScore: undefined }}
        onClose={jest.fn()}
        onDownload={jest.fn()}
      />
    );

    expect(screen.queryByText(/alm.overview.team.submissionScoreValue/)).not.toBeInTheDocument();
  });
});
