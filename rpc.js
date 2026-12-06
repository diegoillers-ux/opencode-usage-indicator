import { Rpc } from "@opencode/plugin/rpc"

const windowSchema = {
  type: "object",
  properties: { remaining: { type: "number" }, reset: { type: "number" } },
  required: ["remaining"],
  additionalProperties: false,
}
const status = {
  checked: { type: "number" },
  note: { type: "string" },
}

export const Usage = Rpc.define({
  id: "local-usage-indicator",
  methods: {
    get: {
      input: { type: "object", additionalProperties: false },
      output: {
        type: "object",
        properties: {
          codex: {
            type: "object",
            properties: { ...status, short: windowSchema, week: windowSchema },
            additionalProperties: false,
          },
          claude: {
            type: "object",
            properties: { ...status, plan: { type: "string" }, short: windowSchema, week: windowSchema },
            additionalProperties: false,
          },
          router: {
            type: "object",
            properties: {
              ...status,
              balance: { type: "number" },
              allowance: { type: "number" },
            },
            additionalProperties: false,
          },
        },
        required: ["codex", "claude", "router"],
        additionalProperties: false,
      },
      errors: {},
    },
  },
  events: {},
})
