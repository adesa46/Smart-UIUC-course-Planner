import { api } from './client';

export interface StatusResponse {
  status: string;
  success: boolean;
  error?: string;
}

export const checkSectionStatus = async (
  year: string,
  term: string,
  subject: string,
  number: string,
  crn: string
): Promise<StatusResponse> => {
  try {
    const response = await api.get<StatusResponse>(`/api/status/${year}/${term}/${subject}/${number}/${crn}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching live status:', error);
    return { success: false, status: 'Unknown', error: String(error) };
  }
};
