import { characterArt } from '../../shared/character-art.js';
// Content owns the scenario; the shared engine owns interaction and navigation.
const firstPlan = {
  label: 'The first plan',
  title: 'One stand, two helpers',
  visual: 'plan',
  numbered: false,
  flowLabel: 'Customer situation and helper roles',
  nodes: [
    { title: 'Customers arrive', detail: 'Some may arrive together.' },
    { title: 'Alex serves', detail: 'Take payments and pour each drink.' },
    { title: 'Sam restocks', detail: 'Keep cups and pitchers stocked.' },
  ],
  note: 'Two helpers · One table · Lemonade already mixed',
};
const revisedPlan = {
  label: 'A revision to test',
  title: 'Sharing the service work',
  visual: 'plan',
  flowLabel: 'Revised customer steps',
  nodes: [
    { title: 'Customers arrive', detail: 'Place an order.' },
    { title: 'Alex takes payment', detail: 'Pass the order to Sam.' },
    { title: 'Sam serves drinks', detail: 'Pour and hand over the lemonade.' },
  ],
  note: 'Restock between customers. Pause and refill if supplies run low.',
};
export const discussionOpening = {
  id: 'discussion-opening',
  contentVersion: 1,
  title: 'Give the discussion a job',
  endNote:
    'Now bring one discussion from your course. Identify a gap, explore possibilities with Babbage if you choose, and build a before-and-after example using your topic.',
  characters: {
    maya: {
      id: 'maya',
      name: 'Maya',
      side: 'left',
      src: characterArt.maya.neutral,
      alt: 'Maya, the student in this fictional story.',
    },
    pixel: {
      id: 'pixel',
      name: 'Professor Pixel',
      side: 'right',
      src: characterArt.pixel.neutral,
      alt: 'Professor Pixel, facing the student.',
    },
  },
  scenes: [
    {
      id: 'student-before',
      portraits: { maya: characterArt.maya.skeptical },
      part: 'The experience',
      title: 'Maya describes the old discussion',
      speaker: 'maya',
      dialogue:
        "I posted my plan and replied to two people. We all said some version of ‘Looks good.’ I could’ve written those replies without reading the plans.",
      board: {
        label: 'The old discussion',
        title: 'The old discussion: post once, reply twice',
        text: 'Describe a successful lemonade stand. Reply to two classmates.',
        note: 'What does the conversation help students do?',
      },
    },
    {
      id: 'meet-plan',
      portraits: { pixel: characterArt.pixel.confident },
      part: 'The example',
      title: 'Pixel introduces the shared plan',
      speaker: 'pixel',
      dialogue:
        "Let’s give each student one part of the stand to figure out. Someone looks at how customers order, someone checks the supplies, and someone works out who does what. Then the group puts one plan together.",
      board: {
        label: 'The supplied facts',
        title: 'A lemonade stand at a community event',
        visual: 'stand',
        facts: [
          'Two helpers and one table with space for two stations.',
          'Lemonade is already mixed in pitchers.',
          'Several customers may arrive together.',
        ],
        note: 'Fictional classroom example. No business experience needed.',
      },
    },
    {
      id: 'spot-hole',
      part: 'The example',
      title: 'Find a useful concern in the first plan',
      speaker: 'pixel',
      portraits: { pixel: characterArt.pixel.skeptical },
      dialogue:
        'Alex takes the money and pours the lemonade. Sam keeps the supplies stocked. Where would the line get held up?',
      board: firstPlan,
      choice: {
        allowAnyResponse: true,
        question:
          'Which reply best helps the group examine its reasoning before changing the plan?',
        options: [
          {
            id: 'roles',
            label:
              'If several customers arrive while supplies are full, what happens when Alex handles both payment and pouring? How could Sam help?',
            correct: true,
            feedback:
              'This tests a specific choice against the supplied facts. The group must explain whether its division of work can handle a rush. The discussion has a job: examine the reasoning behind a decision.',
            narrative: {
              maya: 'I’d picture three people walking up at once. What would Alex do first?',
              pixel:
                'That gives the group something to check. Can Alex keep taking orders while pouring drinks?',
            },
          },
          {
            id: 'drink',
            resultReason:
              'This changes the roles before testing how the original plan works during a rush.',
            label:
              'Have Alex take payments and Sam pour drinks. That division of work will make service faster.',
            feedback:
              'Maya: “I’d put Sam on drinks. Then who grabs more cups when we run out?” Pixel: What would you ask the group before they settle on those jobs?',
            narrative: {
              maya: 'I’d put Sam on drinks. Then who grabs more cups when we run out?',
              pixel:
                'What would you ask the group before they settle on those jobs?',
            },
          },
          {
            id: 'length',
            resultReason:
              'More detail alone does not test whether the division of work can handle a rush.',
            label:
              'Explain the payment, pouring, and restocking steps in more detail so readers can understand the plan.',
            feedback:
              'Maya: “I could write out every step and still leave Alex doing both jobs. Three people walk up, and we’re back where we started.” Pixel: What could you ask them about those three customers?',
            narrative: {
              maya: 'I could write out every step and still leave Alex doing both jobs. Three people walk up, and we’re back where we started.',
              pixel: 'What could you ask them about those three customers?',
            },
          },
        ],
      },
    },
    {
      id: 'peer-question',
      portraits: { pixel: characterArt.pixel.thoughtful },
      part: 'The exchange',
      title: 'Give a peer question a useful job',
      speaker: 'pixel',
      dialogue:
        'Read the other group’s question. What would you ask students to do with it after they read it?',
      board: {
        label: "Another group's question",
        title: 'Could the second helper serve?',
        quote:
          '“If three customers arrive together, Alex has to take each payment and pour each drink. Could Sam help serve while the supplies are full?”',
      },
      choice: {
        question:
          'Which follow-up requirement would make students use this peer question to deepen their reasoning?',
        options: [
          {
            id: 'roles',
            label:
              'Summarize the peer question and describe why feedback is useful when planning a stand.',
            resultReason: 'A summary can leave the group’s own decision and reasoning unexamined.',
            feedback:
              'A summary shows students read the question, but they can still avoid examining their own plan. Require them to connect the concern to their decision and explain their response.',
            narrative: {
              maya: 'I could write ‘They asked about the line’ and turn it in. Our plan would stay exactly the same.',
              pixel:
                'Ask them what they’d do about the line and why. A summary leaves that decision open.',
            },
          },
          {
            id: 'words',
            label:
              'Use the concern about a customer rush to revise or defend the helper roles, explaining the reasons for that decision.',
            correct: true,
            feedback:
              'This makes peer input part of the reasoning students must show. They connect a specific concern to their plan and explain a revision or defense. A required reply alone does not create that connection.',
            narrative: {
              maya: 'Now I’d have to figure out if Sam should jump in. If we keep the jobs as they are, I need to say how we’d handle the line.',
              pixel:
                'Either choice can work here. Ask the group to explain how their plan handles a rush.',
            },
          },
          {
            id: 'agree',
            resultReason:
              'Following a suggestion does not explain why the change addresses the concern.',
            label:
              'Change the helper roles to match the peer suggestion and describe the new plan.',
            feedback:
              'Following a suggestion is not enough to show learning. Students need to evaluate it and explain why they changed the plan. Keeping the original roles can also be worthwhile if their reasons address the concern.',
            narrative: {
              maya: 'I could put Sam on drinks because they told me to. I’d still have to figure out if it helps.',
              pixel:
                'Ask what the change would do for people waiting. The group may have a good reason to keep the original jobs.',
            },
          },
        ],
      },
    },
    {
      id: 'revised-plan',
      part: 'The response',
      title: 'See how the group responds',
      speaker: 'pixel',
      portraits: { pixel: characterArt.pixel.confident },
      dialogue:
        'This group tries splitting the jobs. They’ll still need to see how it works during a rush. Another group could keep the original jobs if they can explain how they’d handle the line.',
      board: revisedPlan,
      choice: {
        question:
          'Which response best shows that the group used peer input to examine its decision?',
        options: [
          {
            id: 'changed',
            resultReason:
              'This names a change, but does not explain why it could address the rush.',
            label:
              'We moved Sam to pouring because the other group recommended sharing service work. Our revised plan uses their suggestion.',
            feedback:
              'This names the suggestion and a change, but leaves the reasoning unstated. Why does the change address the rush, and what still needs testing?',
            narrative: {
              maya: 'We moved Sam to drinks. Reading that back, I can see I never said how it would help when there’s a line.',
              pixel:
                'Why would splitting the jobs help during a rush? What would the group need to try out?',
            },
          },
          {
            id: 'proven',
            resultReason:
              'The revised plan has not been tested, so faster service is still a possibility.',
            label:
              'We split payment and pouring after the peer raised the rush. Both helpers now serve customers, so we know the line will move faster.',
            feedback:
              'This connects the change to the concern, but treats an untested plan as proof. The group still needs to consider the order handoff and what happens when supplies run low.',
            narrative: {
              maya: 'I wrote that it’ll go faster. We haven’t actually tried it with a line yet.',
              pixel:
                'Have them try passing an order from Alex to Sam. What happens if Sam runs out of cups at the same time?',
            },
          },
          {
            id: 'reasoned',
            label:
              'The peer’s rush question exposed a possible delay: Alex does both service steps. We split the roles to let both helpers serve, and will test the order handoff and restocking during a rush.',
            correct: true,
            feedback:
              'This links the peer concern, the decision, and the reasons for it, while naming what remains uncertain. The learning is visible in how students evaluate and use the contribution, not simply in whether they change their answer.',
            narrative: {
              maya: 'We’re trying two people on the line because Alex was doing both jobs. I want to see how we’ll pass orders and keep cups on the table.',
              pixel:
                'The group explains why they split the jobs and what they’ll check during a rush.',
            },
          },
        ],
      },
    },
    {
      id: 'student-after',
      part: 'The response',
      title: 'Maya explains what changed',
      speaker: 'maya',
      portraits: {
        maya: characterArt.maya.friendly,
        pixel: characterArt.pixel.neutral,
      },
      dialogue:
        "We’d given Sam one job: keep the table stocked. When the other group asked about the line, we realized Sam could pour while Alex took payments. We still had to work out when to refill.",
      board: revisedPlan,
    },
    {
      id: 'bridge',
      part: 'Your course',
      title: 'Connect the example to your assignment',
      speaker: 'pixel',
      portraits: { pixel: characterArt.pixel.pleasant },
      dialogue:
        "Think of a discussion you already teach. What decision could a student rethink after reading a classmate’s reply?",
      board: {
        label: 'The teaching move',
        title: 'Give the conversation a purpose',
        nodes: [
          { title: 'Propose', detail: 'Make a choice and explain it.' },
          { title: 'Question', detail: 'Test a specific part.' },
          { title: 'Respond', detail: 'Revise or defend with reasons.' },
        ],
        note: 'One manageable change to one discussion forum.',
      },
    },
  ],
};
