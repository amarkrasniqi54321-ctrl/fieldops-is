export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
}

export function problemResponse(problem: ProblemDetails): Response {
  return Response.json(problem, {
    status: problem.status,
    headers: { "content-type": "application/problem+json" },
  });
}
