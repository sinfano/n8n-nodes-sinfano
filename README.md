# @sinfano/n8n-nodes-sinfano

The official [Sinfano](https://sinfano.com) node for [n8n](https://n8n.io/). Sinfano serves uncensored open models through an API.

Your current model refuses a legitimate prompt, or sends back nothing, and the workflow stops there. This node keeps the answer of your model when it is good, and asks an uncensored model only when it is not.

## Where it helps

- **Moderation:** classify reports that quote insults, threats or explicit messages.
- **Security:** explain a phishing email, a suspicious script or an attack log.
- **Legal and medical text:** summarize files that describe violence, drugs or injuries.
- **Fiction:** write dark scenes without a lecture in the middle.

## Installation

In n8n, open **Settings > Community nodes > Install** and enter `@sinfano/n8n-nodes-sinfano`. See the [n8n guide](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

1. Create an account and an API key on [sinfano.com/api](https://sinfano.com/api).
2. In n8n, create a **Sinfano API** credential and paste the key.

Sinfano is prepaid: you add credits and pay per token. Prices are on the [models page](https://sinfano.com/models).

## Operations

| Operation | What it does |
| --- | --- |
| Generate Text | Sends a prompt and returns the answer |
| Retry if Refused | Returns the previous answer if it is fine. Calls Sinfano if it is empty, looks like a refusal, or finished with `content_filter` |

Each item returns `text` and `retried`. When Sinfano was called, it also returns `model`, `finishReason` and `usage`.

## Example: a safety net after your model

1. Add your usual model node, for example OpenAI.
2. Add **Sinfano > Retry if Refused** after it.
3. Set **Previous Answer** to the text your model returned.
4. Set **Prompt** to the prompt you sent to your model.
5. Read `{{ $json.text }}` in the next node. `{{ $json.retried }}` tells you if Sinfano answered.

If your model node stops with an error when it refuses, set its **On Error** to **Continue** first.

Refusal detection reads the start of the answer and recognizes English phrasing. For other languages, use an **If** node followed by **Generate Text**.

Two ready-made workflows are in the [`examples`](https://github.com/sinfano/n8n-nodes-sinfano/tree/master/examples) folder. Import one, then select your credentials.

## Compatibility

Tested with n8n 3.7.

## License

[MIT](LICENSE)
