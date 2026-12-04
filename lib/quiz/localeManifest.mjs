// Locale-only additions or short editions leave the shared bank intact.
export function resolveQuizLocaleManifest(manifest, locale) {
  const extension = manifest.localeExtensions?.[locale];
  const { localeExtensions, ...base } = manifest;
  if (!extension) return base;
  if (extension.stages !== undefined) {
    const { template, stages, questions: added } = extension;
    const originals = base.structure.stages.flatMap(stage => stage.questionIds);
    if (base.engine.localeParity !== 'independent'
      || Object.keys(extension).some(key => !['template', 'stages', 'questions'].includes(key))
      || !template || !Array.isArray(stages) || stages.length <= base.structure.stages.length
      || !added || typeof added !== 'object' || Array.isArray(added)
      || Object.keys(added).some(id => Object.hasOwn(base.structure.questions, id))
      || !stages.every(stage => typeof stage.id === 'string' && stage.id.trim() && Array.isArray(stage.questionIds))
      || new Set(stages.map(stage => stage.id)).size !== stages.length) {
      throw Error(`Invalid extended quiz journey: ${locale}`);
    }
    const questions = { ...base.structure.questions, ...added };
    const ids = stages.flatMap(stage => stage.questionIds);
    if (new Set(ids).size !== ids.length
      || ids.length !== Object.keys(questions).length
      || !ids.every(id => typeof id === 'string' && Object.hasOwn(questions, id))
      || JSON.stringify(ids.filter(id => Object.hasOwn(base.structure.questions, id))) !== JSON.stringify(originals)) {
      throw Error(`Extended journey must retain original questions and cover its bank exactly: ${locale}`);
    }
    return { ...base, template, structure: { ...base.structure, stages, questions } };
  }
  if (extension.select !== undefined) {
    const ids = extension.select;
    if (extension.template !== 'single-stage-rewarded-v1'
      || Object.keys(extension).some(key => key !== 'template' && key !== 'select')
      || !Array.isArray(ids) || ids.length !== 10 || new Set(ids).size !== ids.length
      || !ids.every(id => typeof id === 'string' && Object.hasOwn(base.structure.questions, id))) {
      throw Error(`Invalid single-round quiz selection: ${locale}`);
    }
    const stages = [{ ...base.structure.stages[0], difficultyLevel: 'final', questionIds: ids }];
    const questions = Object.fromEntries(ids.map(id => [id, base.structure.questions[id]]));
    return { ...base, template: extension.template, structure: { ...base.structure, stages, questions } };
  }
  if (!extension.template || !extension.stageQuestionIds || !extension.questions) throw Error(`Invalid quiz extension: ${locale}`);
  const stages = base.structure.stages.map(stage => {
    const ids = extension.stageQuestionIds[stage.id];
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length) throw Error(`Invalid extension stage: ${locale}/${stage.id}`);
    const originals = ids.filter(id => stage.questionIds.includes(id));
    if (JSON.stringify(originals) !== JSON.stringify(stage.questionIds)) throw Error(`Extension must retain original questions: ${locale}/${stage.id}`);
    return { ...stage, questionIds: ids };
  });
  if (Object.keys(extension.stageQuestionIds).length !== stages.length) throw Error(`Unknown extension stage: ${locale}`);
  for (const id of Object.keys(extension.questions)) {
    if (base.structure.questions[id]) throw Error(`Extension cannot replace shared question: ${id}`);
  }
  const questions = { ...base.structure.questions, ...extension.questions };
  const ids = stages.flatMap(stage => stage.questionIds);
  if (new Set(ids).size !== ids.length || JSON.stringify([...ids].sort()) !== JSON.stringify(Object.keys(questions).sort())) throw Error(`Extension question references differ: ${locale}`);
  return { ...base, template: extension.template, structure: { ...base.structure, stages, questions } };
}

export function baseQuizLocaleText(copy) {
  if (!copy || typeof copy !== 'object' || !Object.hasOwn(copy, 'extended')) return copy;
  const { extended: _extended, ...base } = copy;
  return base;
}

export function resolveQuizLocaleText(manifest, copy, locale) {
  const base = baseQuizLocaleText(copy);
  const extension = manifest.localeExtensions?.[locale];
  if (extension?.stages !== undefined) {
    const extended = copy?.extended;
    const exactKeys = (value, keys) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
      && JSON.stringify(Object.keys(value).sort()) === JSON.stringify([...keys].sort());
    if (!exactKeys(extended, ['about', 'career', 'stages', 'summary'])
      || !exactKeys(extended.stages, extension.stages.map(stage => stage.id))) {
      throw Error(`Invalid extended quiz copy: ${locale}`);
    }
    const originalQuestions = Object.assign({}, ...Object.values(base.stages).map(stage => stage.questions));
    const stages = Object.fromEntries(extension.stages.map(stage => {
      const copy = extended.stages[stage.id];
      const addedIds = stage.questionIds.filter(id => Object.hasOwn(extension.questions, id));
      if (!exactKeys(copy?.questions, addedIds)) throw Error(`Invalid added question copy: ${locale}/${stage.id}`);
      return [stage.id, { ...copy, questions: Object.fromEntries(stage.questionIds.map(id => {
        const original = Object.hasOwn(originalQuestions, id);
        const question = original ? originalQuestions[id] : copy.questions[id];
        // Keep the visible theme in one place and retire the short-edition
        // header when a shared question is played in the longer journey.
        return [id, { ...question, headerLabel: (original ? undefined : question.headerLabel) ?? copy.title }];
      })) }];
    }));
    return { ...base, ...extended, stages };
  }
  // For a short edition selected from a long bank, reuse the authored final
  // checkpoint rather than carrying a "next round" prompt into the result.
  const ids = manifest.localeExtensions?.[locale]?.select;
  if (ids === undefined) return base;
  const [first] = manifest.structure.stages;
  const final = manifest.structure.stages.at(-1);
  const questions = Object.assign({}, ...Object.values(copy.stages).map(stage => stage.questions));
  return {
    ...copy,
    stages: {
      [first.id]: { ...copy.stages[first.id], questions: Object.fromEntries(ids.map(id => [id, questions[id]])) },
    },
    career: { ...copy.career, stages: { [first.id]: copy.career.stages[final.id] } },
  };
}
