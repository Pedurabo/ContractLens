export type MultiDocumentChatRouteDependencies = {
  getAuthenticatedPrincipal: (request: Request) => Promise<unknown | null>;
  unauthenticatedResponse: () => Response;
  resourceAuthorizationGate: () => { allowed: boolean; response: Response };
};

/**
 * Isolated HTTP handler factory for the deliberately closed multi-document
 * chat route. It authenticates first, then returns the resource gate response.
 * It must not parse the request body or perform protected work while gated.
 */
export function createMultiDocumentChatPostHandler(
  dependencies: MultiDocumentChatRouteDependencies,
): (request: Request) => Promise<Response> {
  return async function POST(request: Request): Promise<Response> {
    if (!(await dependencies.getAuthenticatedPrincipal(request))) {
      return dependencies.unauthenticatedResponse();
    }

    return dependencies.resourceAuthorizationGate().response;
  };
}
