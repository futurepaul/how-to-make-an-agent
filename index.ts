import OpenAI from "openai";
import { $ } from "bun";
import type { Tool } from "openai/resources/responses/responses.mjs";
const client = new OpenAI();

const tools: Tool[] = [
  {
    type: "function",
    name: "read_file",
    description: "Read a file",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "The path to the file" },
      },
      required: ["path"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "write_file",
    description: "Write to a file",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "The path to the file" },
        content: { type: "string", description: "The content to write to the file" },
      },
      required: ["path", "content"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "run_bash_command",
    description: "Run a bash command",
    parameters: {
      type: "object",
      properties: {
        command: { type: "string", description: "The command to run" },
      },
      required: ["command"],
      additionalProperties: false,
    },
    strict: true,
  }
];

const conversation = {
  lastResponseId: "",
  tools: tools,
};

async function readFile(path: string): Promise<string> {
  const file = Bun.file(path);
  return await file.text();
}

async function writeFile(path: string, content: string): Promise<void> {
  const file = Bun.file(path);
  await file.write(content);
}

async function runBashCommand(command: string): Promise<string> {
  const { stdout } = await $`bash -lc ${command}`;
  return stdout.toString();
}

type ConversationInputItem =
  | { role: "user"; content: string }
  | { type: "function_call_output"; call_id: string; output: string };

const input_list: ConversationInputItem[] = [];

async function main() {
  const prompt = "Type something: ";
  while (true) {
    process.stdout.write(prompt);
    const input = await new Promise<string>((resolve) => {
      process.stdin.once("data", (data) => {
        const line = data.toString().trim();
        resolve(line);
      });
    });

    input_list.push({ role: "user", content: input });

    try {
      let response = await client.responses.create({
        model: "gpt-5",
        input,
        tools: conversation.tools as Tool[],
        previous_response_id: conversation.lastResponseId || undefined,
      });

      for (const item of response.output) {
        if (item.type === "function_call") {
          if (item.name === "read_file") {
            const args = typeof item.arguments === "string"
              ? JSON.parse(item.arguments)
              : item.arguments;
            const filePath = args.path as string;
            const result = await readFile(filePath);
            input_list.push({
              type: "function_call_output",
              call_id: item.call_id,
              output: JSON.stringify({ content: result }),
            });
          }
          if (item.name === "write_file") {
            const args = typeof item.arguments === "string"
              ? JSON.parse(item.arguments)
              : item.arguments;
            const filePath = args.path as string;
            const content = args.content as string;
            await writeFile(filePath, content);
            input_list.push({
              type: "function_call_output",
              call_id: item.call_id,
              output: JSON.stringify({ content: "File written successfully" }),
            });
          }
          if (item.name === "run_bash_command") {
            const args = typeof item.arguments === "string"
              ? JSON.parse(item.arguments)
              : item.arguments;
            const command = args.command as string;
            const result = await runBashCommand(command);
            input_list.push({
              type: "function_call_output",
              call_id: item.call_id,
              output: JSON.stringify({ content: result }),
            });
          }
        }
      }

      console.log("Final input:");
      console.log(JSON.stringify(input_list, null, 2));

      response = await client.responses.create({
        model: "gpt-5",
        input: input_list,
        tools: conversation.tools as Tool[],
        previous_response_id: response.id,
      });

      conversation.lastResponseId = response.id;
      console.log(response.output_text);
    } catch (error) {
      console.error(error);
    }
  }
}

await main();
