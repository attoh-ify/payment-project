export interface paginatedResponse {
  message: string,
  status: boolean,
  data: {
    total: number,
    limit: number,
    skip: number,
    items: any[],
  },
};

export interface response {
  message: string,
  status: boolean,
  data: any | null,
};
