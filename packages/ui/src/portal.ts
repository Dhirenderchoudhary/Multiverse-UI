import type { Universe } from './types'

const vertex = `
attribute vec2 pos;
void main(){gl_Position=vec4(pos,0.,1.);}
`
const fragment = `
precision mediump float;
uniform vec2 center;
uniform float time, aspect, world;
void main(){
 vec2 d=(gl_FragCoord.xy-center)/aspect;
 float a=atan(d.y,d.x);
 float r=length(d);
 float n=sin(8.*a+7.*time)*sin(13.*a-9.*time);
 float front=time*(2.-time);
 float rough=world<.5 ? .015*n : world<1.5 ? .03*abs(n) : .05*pow(abs(n),.5);
 float delta=abs(front-r+rough);
 float edge=exp(-delta*85.);
 float streak=pow(.5+.5*sin(120.*a+4.*sin(37.*a)+3.*r),8.);
 float halo=exp(-delta*12.)*(.11+streak*.58);
 float fringe=exp(-abs(front-r+rough-.014)*230.);
 vec3 tint=world<.5?vec3(1.,.16,.025):world<1.5?vec3(.05,.44,1.):vec3(.65,.12,.97);
 vec3 col=mix(tint,vec3(1.,.93,.55),edge)+fringe*vec3(.25,.25,1.);
 gl_FragColor=vec4(col,(edge*.72+halo+fringe*.5)*(1.-time));
}
`
let stop: (() => void) | undefined
export function portal(x: number, y: number, universe: Universe, intensity = 1) {
  if (
    typeof window === 'undefined' ||
    !intensity ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return
  stop?.()
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 1100 / innerWidth)
  canvas.width = innerWidth * scale
  canvas.height = innerHeight * scale
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false })
  if (!gl) return
  const program = gl.createProgram()!
  function attach(type: number, text: string) {
    const shader = gl!.createShader(type)!
    gl!.shaderSource(shader, text)
    gl!.compileShader(shader)
    gl!.attachShader(program, shader)
    gl!.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER, vertex)
  attach(gl.FRAGMENT_SHADER, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(program, 'pos')
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
  gl.uniform2f(gl.getUniformLocation(program, 'center'), x * scale, (innerHeight - y) * scale)
  gl.uniform1f(gl.getUniformLocation(program, 'world'), ['marvel', 'dc', 'anime'].indexOf(universe))
  gl.uniform1f(gl.getUniformLocation(program, 'aspect'), Math.hypot(canvas.width, canvas.height))
  const time = gl.getUniformLocation(program, 'time')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText =
    'position:fixed;inset:0;pointer-events:none;width:100%;height:100%;z-index:9998;opacity:' +
    Math.min(1, intensity)
  document.body.appendChild(canvas)
  let frame = 0
  const start = performance.now()
  stop = () => {
    cancelAnimationFrame(frame)
    canvas.remove()
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    stop = undefined
  }
  const tick = (now: number) => {
    const t = Math.max(0, (now - start) / 630)
    if (t >= 1) {
      stop?.()
      return
    }
    gl.uniform1f(time, t)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return stop
}
