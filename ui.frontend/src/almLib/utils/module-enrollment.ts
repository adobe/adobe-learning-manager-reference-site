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
import { PrimeLearningObject } from '../models/PrimeModels';
import { COMPLETED, WAITING } from './constants';
import { hasSingleActiveInstance } from './hooks';

export const isInstanceSwitchEnabledFor = (training: PrimeLearningObject): boolean =>
  !!training.instanceSwitchEnabled &&
  (training.enrollment?.state !== COMPLETED || training.enrollment?.progressPercent === 100);

// Mirrors the branches of handleEnrollment in PrimeTrainingPageMetaData that show a dialog before enrolling.
export const hasEnrollmentConfirmationDialog = (training: PrimeLearningObject): boolean => {
  const primaryEnrollment = training.enrollment;
  if (!primaryEnrollment || hasSingleActiveInstance(training)) {
    return false;
  }
  return (
    primaryEnrollment.state === WAITING ||
    isInstanceSwitchEnabledFor(training) ||
    !!training.multienrollmentEnabled
  );
};
