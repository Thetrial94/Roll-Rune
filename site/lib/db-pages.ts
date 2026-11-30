import { ScanCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "@/lib/db";

/** DynamoDB applies the 1 MB page limit before filtering, even for empty pages. */
export async function readAllPages(command: ScanCommand | QueryCommand) {
  const items: unknown[] = [];
  let cursor = command.input.ExclusiveStartKey;
  do {
    const page = await docClient.send(command instanceof ScanCommand
      ? new ScanCommand({ ...command.input, ExclusiveStartKey: cursor })
      : new QueryCommand({ ...command.input, ExclusiveStartKey: cursor }));
    items.push(...(page.Items ?? []));
    cursor = page.LastEvaluatedKey;
  } while (cursor && Object.keys(cursor).length > 0);
  return { Items: items };
}

export function isConditionalConflict(error: unknown): boolean {
  return error instanceof Error && error.name === "ConditionalCheckFailedException";
}
