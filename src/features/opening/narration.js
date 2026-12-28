// Keep speech tied to the same authored content as the visible story and guide.
export function storyNarration(scenario, scene, state) {
  if (scene.feedbackSpeaker || state.storyStage === 'dialogue')
    return [
      {
        speaker: scene.speaker,
        text: `${scenario.characters[scene.speaker].name}. ${[scene.dialogue].flat().join(' ')}`,
      },
    ];
  const board = scene.board;
  if (state.storyStage === 'question' && scene.choice) {
    const choice = scene.choice;
    return [
      {
        text: [board.title, choice.question, ...choice.options.map((option) => option.label)].join(
          '. ',
        ),
      },
    ];
  }
  return [
    {
      text: [
        board.title,
        board.quote && board.label,
        board.quote,
        board.text,
        ...(board.facts || []),
        ...(board.nodes || []).map((node) => `${node.title}. ${node.detail}`),
        board.note,
        ...(scene === scenario.scenes.at(-1) ? [scenario.endNote] : []),
      ]
        .filter(Boolean)
        .join('. '),
    },
  ];
}
