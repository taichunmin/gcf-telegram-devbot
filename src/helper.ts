import * as _ from 'lodash-es'

/** @inline */
export type MiddlewareComposeFn<T extends object = Record<string, any>> = (ctx: T, next: () => Promise<unknown>) => Promise<unknown>

/** The function returned by `middlewareCompose`; `ctx` and `next` may be omitted. */
export type ComposedMiddleware<T extends object = Record<string, any>> = (ctx?: T, next?: MiddlewareComposeFn<T>) => Promise<unknown>

enum MiddlewareStatus {
  PENDING,
  STARTED,
  FINISHED,
  ERROR,
}

export function middlewareCompose<T extends object = Record<string, any>> (middlewares: Array<MiddlewareComposeFn<T>>): ComposedMiddleware<T> {
  // 型態檢查
  if (!_.isArray(middlewares)) throw new TypeError('Middleware stack must be an array!')
  if (_.some(middlewares, fn => !_.isFunction(fn))) throw new TypeError('Middleware must be composed of functions!')

  return async (context = {} as T, next?: MiddlewareComposeFn<T>) => {
    const cloned = [...middlewares, ...(_.isFunction(next) ? [next] : [])]
    if (cloned.length === 0) return
    const executed = _.times(cloned.length + 1, () => MiddlewareStatus.PENDING)
    const dispatch = async (cur: number): Promise<unknown> => {
      if (executed[cur] !== MiddlewareStatus.PENDING) throw new Error(`middleware[${cur}] called multiple times`)
      if (cur >= cloned.length) {
        executed[cur] = MiddlewareStatus.FINISHED
        return
      }
      try {
        executed[cur] = MiddlewareStatus.STARTED
        const result = await cloned[cur](context, async () => await dispatch(cur + 1))
        if (executed[cur + 1] === MiddlewareStatus.STARTED) throw new Error(`next() in middleware[${cur}] should be awaited`)
        executed[cur] = MiddlewareStatus.FINISHED
        return result
      } catch (err) {
        executed[cur] = MiddlewareStatus.ERROR
        if (_.isString(err.stack)) err.stack = err.stack.replace(/at async dispatch[^\n]+\n[^\n]+\n\s*/g, '')
        throw err
      }
    }
    return await dispatch(0)
  }
}
