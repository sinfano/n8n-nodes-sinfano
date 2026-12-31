import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { isRefusal } from './refusal';

const BASE_URL = 'https://sinfano.com/v1';

export class Sinfano implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Sinfano',
		name: 'sinfano',
		icon: 'file:sinfano.svg',
		group: ['transform'],
		version: [1],
		subtitle: '={{$parameter["operation"] === "retryRefused" ? "Retry if refused" : "Generate text"}}',
		description: 'Generate text with uncensored open models, or retry a prompt another model refused',
		defaults: { name: 'Sinfano' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [{ name: 'sinfanoApi', required: true }],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Generate Text',
						value: 'generate',
						action: 'Generate text',
						description: 'Send a prompt and get the answer',
					},
					{
						name: 'Retry if Refused',
						value: 'retryRefused',
						action: 'Retry a refused prompt',
						description:
							'Keep the answer of your current model, and call Sinfano only when it refused or came back empty',
					},
				],
				default: 'generate',
			},
			{
				displayName: 'Previous Answer',
				name: 'previousAnswer',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description:
					'Answer of your current model. If it is a refusal or empty, the prompt goes to Sinfano. Otherwise it is returned unchanged, at no cost.',
				displayOptions: { show: { operation: ['retryRefused'] } },
			},
			{
				displayName: 'Previous Finish Reason',
				name: 'previousFinishReason',
				type: 'string',
				default: '',
				placeholder: 'content_filter',
				description: 'Optional. The value content_filter always counts as a refusal.',
				displayOptions: { show: { operation: ['retryRefused'] } },
			},
			{
				displayName: 'Model Name or ID',
				name: 'model',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getModels' },
				default: 'sf-glm5.3-fl-uncensored',
				required: true,
				description:
					'Prices are on https://sinfano.com/models. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Prompt',
				name: 'prompt',
				type: 'string',
				typeOptions: { rows: 5 },
				default: '',
				required: true,
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add option',
				default: {},
				options: [
					{
						displayName: 'Maximum Tokens',
						name: 'max_tokens',
						type: 'number',
						typeOptions: { minValue: 1 },
						default: 4096,
						description: 'Upper limit of the answer length, reasoning included',
					},
					{
						displayName: 'System Message',
						name: 'system',
						type: 'string',
						typeOptions: { rows: 3 },
						default: '',
						description: 'Instructions that apply to the whole request',
					},
					{
						displayName: 'Temperature',
						name: 'temperature',
						type: 'number',
						typeOptions: { minValue: 0, maxValue: 2, numberPrecision: 1 },
						default: 1,
						description: 'Lower is more predictable, higher is more varied',
					},
				],
			},
		],
	};

	methods = {
		loadOptions: {
			async getModels(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const { data } = (await this.helpers.httpRequestWithAuthentication.call(this, 'sinfanoApi', {
					url: `${BASE_URL}/models`,
					json: true,
				})) as { data: Array<{ id: string; name?: string }> };
				return data.map(({ id, name }) => ({ name: name ?? id, value: id }));
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const results: INodeExecutionData[] = [];

		for (let i = 0; i < this.getInputData().length; i++) {
			try {
				if (this.getNodeParameter('operation', i) === 'retryRefused') {
					const previous = String(this.getNodeParameter('previousAnswer', i, '') ?? '');
					const reason = String(this.getNodeParameter('previousFinishReason', i, '') ?? '');
					if (!isRefusal(previous, reason)) {
						results.push({ json: { text: previous, retried: false }, pairedItem: i });
						continue;
					}
				}

				const prompt = this.getNodeParameter('prompt', i) as string;
				if (!prompt) {
					throw new NodeOperationError(this.getNode(), 'The prompt is empty', { itemIndex: i });
				}
				const { system, ...options } = this.getNodeParameter('options', i, {}) as IDataObject;
				const answer = await this.helpers.httpRequestWithAuthentication.call(this, 'sinfanoApi', {
					method: 'POST',
					url: `${BASE_URL}/chat/completions`,
					body: {
						...options,
						model: this.getNodeParameter('model', i),
						messages: [
							...(system ? [{ role: 'system', content: system }] : []),
							{ role: 'user', content: prompt },
						],
					},
					json: true,
				});
				const [choice] = answer.choices;
				results.push({
					json: {
						text: choice.message.content ?? '',
						retried: this.getNodeParameter('operation', i) === 'retryRefused',
						model: answer.model,
						finishReason: choice.finish_reason,
						usage: answer.usage,
					},
					pairedItem: i,
				});
			} catch (error) {
				if (this.continueOnFail()) {
					results.push({ json: { error: error.message }, pairedItem: i });
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error.message, { itemIndex: i });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [results];
	}
}
