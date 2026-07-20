import {
  ApiError,
  type BackgroundRequest,
  type BackgroundResponse,
  type CredentialStatus,
  type SearchResult,
} from '@/types';

/** Popup-side helper: send a typed request to the background worker. */
async function sendRequest<T>(request: BackgroundRequest): Promise<T> {
  let response: BackgroundResponse<T>;
  try {
    response = (await chrome.runtime.sendMessage(request)) as BackgroundResponse<T>;
  } catch {
    throw new ApiError('UNKNOWN', 'Could not reach the extension background worker. Try reloading the extension.');
  }
  if (!response) {
    throw new ApiError('UNKNOWN', 'No response from the background worker. Try reloading the extension.');
  }
  if (!response.ok) {
    throw new ApiError(response.code, response.error);
  }
  return response.data;
}

export function searchOpportunities(keyword: string): Promise<SearchResult> {
  return sendRequest<SearchResult>({ type: 'SEARCH', keyword });
}

export function getCredentialStatus(): Promise<CredentialStatus> {
  return sendRequest<CredentialStatus>({ type: 'GET_CREDENTIAL_STATUS' });
}
