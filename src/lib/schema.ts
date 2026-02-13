import { z } from 'zod'

import type { JsonComponentOptions, NextJsonComponentOptions, TemplateNode } from './types'

const primitiveSchema = z.union([z.string(), z.number(), z.boolean(), z.null()])

const variableNamePattern = /^[A-Za-z_$][\w$]*$/

export const templateNodeSchema: z.ZodType<TemplateNode> = z.lazy(() =>
  z
    .object({
      type: z.string().optional(),
      name: z.string().optional(),
      props: z.record(z.string(), z.unknown()).optional(),
      children: z.array(z.union([primitiveSchema, templateNodeSchema])).optional(),
      $if: z.string().optional(),
      $each: z.string().optional(),
      $key: z.string().optional(),
      $as: z.string().optional(),
    })
    .superRefine((node, ctx) => {
      if (node.$each && node.$as && !variableNamePattern.test(node.$as)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: '$as must be a valid variable name',
          path: ['$as'],
        })
      }
    })
)

export const jsonComponentOptionsSchema: z.ZodType<JsonComponentOptions> = z.object({
  initialState: z.record(z.string(), z.unknown()).optional(),
  actions: z
    .record(z.string(), z.union([z.string(), z.custom<(...args: unknown[]) => unknown>((value) => typeof value === 'function')]))
    .optional(),
  components: z.record(z.string(), z.any()).optional(),
  contexts: z.record(z.string(), z.any()).optional(),
})

export const nextJsonComponentOptionsSchema: z.ZodType<NextJsonComponentOptions> = z
  .object({
    components: z.record(z.string(), z.any()).optional(),
  })
  .strict()

export const validateTemplateNode = (input: unknown) => templateNodeSchema.safeParse(input)

export const validateJsonComponentOptions = (input: unknown) => jsonComponentOptionsSchema.safeParse(input)

export const validateNextJsonComponentOptions = (input: unknown) => nextJsonComponentOptionsSchema.safeParse(input)
