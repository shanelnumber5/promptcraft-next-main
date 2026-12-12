const assert = require('node:assert/strict');
(async () => {
  const { chatmtProfile } = await import('../../netlify/functions/lib/chatmt-profile.js');
  const { getAnalysisContract_ } = await import('../../netlify/functions/lib/analysis-contracts.js');
  const { handleChatmt, parseChatmtAnalysis } = await import('../../netlify/functions/lib/chatmt.js');
  const contract = getAnalysisContract_({ analysis_type: 'scenario1' });
  const env = { ...process.env };
  try {
    delete process.env.CHATMT_INTERACTIVE_MODEL;
    const short = chatmtProfile({ response_kind: 'perspectives', max_output_tokens: 1400 }, contract, 'draft-model');
    assert.equal(short.model, 'anthropic.claude-sonnet-5-5');
    assert.equal(short.maxTokens, 1400, 'Short readings no longer inherit a 5000-token floor');
    assert.deepEqual(short.schema.required, ['version','maya','pixel']);
    const quotedProfile = chatmtProfile({response_kind:'perspectives',messages:[{role:'user',content:JSON.stringify({current_draft_quote_options:['Compare two t-test outputs']})}]},contract,'draft-model');
    assert.deepEqual(quotedProfile.schema.properties.maya.properties.draft_quote.enum,['Compare two t-test outputs']);
    assert(quotedProfile.schema.properties.pixel.required.includes('draft_quote'));
    assert.equal(chatmtProfile({response_kind:'targeted_revision'},contract,'draft-model').model,'anthropic.claude-sonnet-5-5');
    const draft = chatmtProfile({ response_kind: 'draft', max_output_tokens: 3500 }, contract, 'draft-model');
    assert.equal(draft.model, 'draft-model');
    assert(draft.schema.required.includes('revised_discussion_prompt'));
    const legacy = chatmtProfile({}, contract, 'configured-model');
    assert.equal(legacy.model, 'configured-model');
    process.env.CHATMT_INTERACTIVE_MODEL = 'override-model';
    assert.equal(chatmtProfile({ response_kind: 'review' }, contract, 'draft-model').model, 'override-model');
    process.env.CHATMT_API_KEY = 'test-placeholder';
    process.env.CHATMT_BASE_URL = 'https://my.chatmt.ai/bedrock';
    process.env.CHATMT_MODEL = 'draft-model';
    const incoming = { analysis_type: 'scenario1', response_kind: 'perspectives', max_output_tokens: 1400, messages: [{ role: 'user', content: 'Fictional activity' }] };
    const result = await handleChatmt({ httpMethod: 'POST', body: JSON.stringify(incoming) }, getAnalysisContract_, (status, body) => ({ status, body }), 'test', {
      fetchImpl: async (url, options) => {
        assert.equal(url, 'https://my.chatmt.ai/bedrock/v1/messages');
        const sent = JSON.parse(options.body);
        assert.equal(sent.model, 'override-model');
        assert.equal(sent.max_tokens, 1400);
        assert(sent.system.includes('Use no em dashes in original prose'));
        assert(sent.system.includes('Preserve exact quotations'));
        assert(sent.system.includes('Keep their voices distinct'));
        assert(sent.system.includes('You are writing the separate Maya and Pixel dialogue turns specified below.'));
        assert(sent.system.includes('Return only a valid JSON object matching this schema:'));
        assert.deepEqual(sent.messages, incoming.messages);
        return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify({version:1,maya:{emotion:'thoughtful',text:'Grounded character feedback'},pixel:{emotion:'explaining',text:'A separate teaching perspective'}}) }], stop_reason: 'end_turn', model: sent.model }));
      },
    });
    assert.equal(result.status, 200);
    assert.equal(JSON.parse(result.body.analysis.feedback_summary).maya.text, 'Grounded character feedback');
    assert.deepEqual(result.body.analysis.input_quality, { usable: true, concerns: [] });
    assert.equal(result.body.analysis.revised_discussion_prompt, '');
    assert.deepEqual(parseChatmtAnalysis('Here is the result: {"feedback_summary":"Line one\nLine two"} done.'), {feedback_summary:'Line one\nLine two'});
    assert.throws(() => parseChatmtAnalysis('{"feedback_summary":"unfinished'), SyntaxError);
    for (const kind of ['draft', 'review', 'targeted_revision']) {
      const request = { ...incoming, response_kind: kind, system: 'Fictional caller instruction', messages: [{ role: 'user', content: 'Keep this exact quotation: “Tradeoffs—our example.”' }] };
      let sent;
      const response = await handleChatmt({httpMethod:'POST',body:JSON.stringify(request)},getAnalysisContract_,(status,body)=>({status,body}),'writing-test',{
        fetchImpl: async (_url,options) => {
          sent = JSON.parse(options.body);
          return new Response(JSON.stringify({content:[{type:'text',text:JSON.stringify({feedback_summary:'Fictional feedback',revised_discussion_prompt:'Fictional draft'})}],stop_reason:'end_turn'}));
        }
      });
      assert.equal(response.status,200);
      assert(sent.system.startsWith(request.system));
      assert(sent.system.includes("You are Babbage, PromptCraft's instructional-design collaborator."));
      for (const guidance of ['Preserve exact quotations','Keep uncertainty that affects a design decision','never invent quotes, citations, outcomes, or details','Preserve blanks and placeholders','Follow the existing response contract']) assert(sent.system.includes(guidance));
      assert(sent.system.includes(JSON.stringify(chatmtProfile(request,contract,'draft-model').schema)));
      assert.deepEqual(sent.messages, request.messages, 'Writing guidance never rewrites educator data or quotations');
    }
    let attempts = 0;
    const recovered = await handleChatmt({httpMethod:'POST', body:JSON.stringify(incoming)}, getAnalysisContract_, (status,body)=>({status,body}), 'retry-test', {
      fetchImpl: async () => new Response(JSON.stringify({content:[{type:'text',text:++attempts === 1 ? '{"feedback_summary":"truncated' : '{"feedback_summary":"Complete feedback"}'}],stop_reason:'end_turn'}))
    });
    assert.equal(attempts,2);
    assert.equal(recovered.status,200);
    console.log('PASS: interactive model routing, bounded token budgets, minimal feedback output and compatible response envelopes. Mocked provider.');
  } finally {
    for (const key of ['CHATMT_INTERACTIVE_MODEL','CHATMT_API_KEY','CHATMT_BASE_URL','CHATMT_MODEL']) {
      if (env[key] === undefined) delete process.env[key]; else process.env[key] = env[key];
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
