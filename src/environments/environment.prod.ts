import { EnvironmentModel } from './environment-model';

export const environment: EnvironmentModel = {
  production: true,
  apiUrl: '/assets/data', // 'https://jira-clone-angular-api.herokuapp.com'
  // Add your OpenAI API key here. It is sent directly from the browser to OpenAI.
  openAiApiKey: '',
  openAiModel: 'gpt-4o-mini'
};
