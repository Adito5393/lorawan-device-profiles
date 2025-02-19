(function(f){if(typeof exports==="object"&&typeof module!=="undefined"){module.exports=f()}else if(typeof define==="function"&&define.amd){define([],f)}else{var g;if(typeof window!=="undefined"){g=window}else if(typeof global!=="undefined"){g=global}else if(typeof self!=="undefined"){g=self}else{g=this}g.decodeUplink = f()}})(function(){var define,module,exports;return (function(){function r(e,n,t){function o(i,f){if(!n[i]){if(!e[i]){var c="function"==typeof require&&require;if(!f&&c)return c(i,!0);if(u)return u(i,!0);var a=new Error("Cannot find module '"+i+"'");throw a.code="MODULE_NOT_FOUND",a}var p=n[i]={exports:{}};e[i][0].call(p.exports,function(r){var n=e[i][1][r];return o(n||r)},p,p.exports,r,e,n,t)}return n[i].exports}for(var u="function"==typeof require&&require,i=0;i<t.length;i++)o(t[i]);return o}return r})()({1:[function(require,module,exports){
  "use strict";
  module.exports = asPromise;
  
  /**
   * Callback as used by {@link util.asPromise}.
   * @typedef asPromiseCallback
   * @type {function}
   * @param {Error|null} error Error, if any
   * @param {...*} params Additional arguments
   * @returns {undefined}
   */
  
  /**
   * Returns a promise from a node-style callback function.
   * @memberof util
   * @param {asPromiseCallback} fn Function to call
   * @param {*} ctx Function context
   * @param {...*} params Function arguments
   * @returns {Promise<*>} Promisified function
   */
  function asPromise(fn, ctx/*, varargs */) {
      var params  = new Array(arguments.length - 1),
          offset  = 0,
          index   = 2,
          pending = true;
      while (index < arguments.length)
          params[offset++] = arguments[index++];
      return new Promise(function executor(resolve, reject) {
          params[offset] = function callback(err/*, varargs */) {
              if (pending) {
                  pending = false;
                  if (err)
                      reject(err);
                  else {
                      var params = new Array(arguments.length - 1),
                          offset = 0;
                      while (offset < params.length)
                          params[offset++] = arguments[offset];
                      resolve.apply(null, params);
                  }
              }
          };
          try {
              fn.apply(ctx || null, params);
          } catch (err) {
              if (pending) {
                  pending = false;
                  reject(err);
              }
          }
      });
  }
  
  },{}],2:[function(require,module,exports){
  "use strict";
  
  /**
   * A minimal base64 implementation for number arrays.
   * @memberof util
   * @namespace
   */
  var base64 = exports;
  
  /**
   * Calculates the byte length of a base64 encoded string.
   * @param {string} string Base64 encoded string
   * @returns {number} Byte length
   */
  base64.length = function length(string) {
      var p = string.length;
      if (!p)
          return 0;
      var n = 0;
      while (--p % 4 > 1 && string.charAt(p) === "=")
          ++n;
      return Math.ceil(string.length * 3) / 4 - n;
  };
  
  // Base64 encoding table
  var b64 = new Array(64);
  
  // Base64 decoding table
  var s64 = new Array(123);
  
  // 65..90, 97..122, 48..57, 43, 47
  for (var i = 0; i < 64;)
      s64[b64[i] = i < 26 ? i + 65 : i < 52 ? i + 71 : i < 62 ? i - 4 : i - 59 | 43] = i++;
  
  /**
   * Encodes a buffer to a base64 encoded string.
   * @param {Uint8Array} buffer Source buffer
   * @param {number} start Source start
   * @param {number} end Source end
   * @returns {string} Base64 encoded string
   */
  base64.encode = function encode(buffer, start, end) {
      var parts = null,
          chunk = [];
      var i = 0, // output index
          j = 0, // goto index
          t;     // temporary
      while (start < end) {
          var b = buffer[start++];
          switch (j) {
              case 0:
                  chunk[i++] = b64[b >> 2];
                  t = (b & 3) << 4;
                  j = 1;
                  break;
              case 1:
                  chunk[i++] = b64[t | b >> 4];
                  t = (b & 15) << 2;
                  j = 2;
                  break;
              case 2:
                  chunk[i++] = b64[t | b >> 6];
                  chunk[i++] = b64[b & 63];
                  j = 0;
                  break;
          }
          if (i > 8191) {
              (parts || (parts = [])).push(String.fromCharCode.apply(String, chunk));
              i = 0;
          }
      }
      if (j) {
          chunk[i++] = b64[t];
          chunk[i++] = 61;
          if (j === 1)
              chunk[i++] = 61;
      }
      if (parts) {
          if (i)
              parts.push(String.fromCharCode.apply(String, chunk.slice(0, i)));
          return parts.join("");
      }
      return String.fromCharCode.apply(String, chunk.slice(0, i));
  };
  
  var invalidEncoding = "invalid encoding";
  
  /**
   * Decodes a base64 encoded string to a buffer.
   * @param {string} string Source string
   * @param {Uint8Array} buffer Destination buffer
   * @param {number} offset Destination offset
   * @returns {number} Number of bytes written
   * @throws {Error} If encoding is invalid
   */
  base64.decode = function decode(string, buffer, offset) {
      var start = offset;
      var j = 0, // goto index
          t;     // temporary
      for (var i = 0; i < string.length;) {
          var c = string.charCodeAt(i++);
          if (c === 61 && j > 1)
              break;
          if ((c = s64[c]) === undefined)
              throw Error(invalidEncoding);
          switch (j) {
              case 0:
                  t = c;
                  j = 1;
                  break;
              case 1:
                  buffer[offset++] = t << 2 | (c & 48) >> 4;
                  t = c;
                  j = 2;
                  break;
              case 2:
                  buffer[offset++] = (t & 15) << 4 | (c & 60) >> 2;
                  t = c;
                  j = 3;
                  break;
              case 3:
                  buffer[offset++] = (t & 3) << 6 | c;
                  j = 0;
                  break;
          }
      }
      if (j === 1)
          throw Error(invalidEncoding);
      return offset - start;
  };
  
  /**
   * Tests if the specified string appears to be base64 encoded.
   * @param {string} string String to test
   * @returns {boolean} `true` if probably base64 encoded, otherwise false
   */
  base64.test = function test(string) {
      return /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(string);
  };
  
  },{}],3:[function(require,module,exports){
  "use strict";
  module.exports = EventEmitter;
  
  /**
   * Constructs a new event emitter instance.
   * @classdesc A minimal event emitter.
   * @memberof util
   * @constructor
   */
  function EventEmitter() {
  
      /**
       * Registered listeners.
       * @type {Object.<string,*>}
       * @private
       */
      this._listeners = {};
  }
  
  /**
   * Registers an event listener.
   * @param {string} evt Event name
   * @param {function} fn Listener
   * @param {*} [ctx] Listener context
   * @returns {util.EventEmitter} `this`
   */
  EventEmitter.prototype.on = function on(evt, fn, ctx) {
      (this._listeners[evt] || (this._listeners[evt] = [])).push({
          fn  : fn,
          ctx : ctx || this
      });
      return this;
  };
  
  /**
   * Removes an event listener or any matching listeners if arguments are omitted.
   * @param {string} [evt] Event name. Removes all listeners if omitted.
   * @param {function} [fn] Listener to remove. Removes all listeners of `evt` if omitted.
   * @returns {util.EventEmitter} `this`
   */
  EventEmitter.prototype.off = function off(evt, fn) {
      if (evt === undefined)
          this._listeners = {};
      else {
          if (fn === undefined)
              this._listeners[evt] = [];
          else {
              var listeners = this._listeners[evt];
              for (var i = 0; i < listeners.length;)
                  if (listeners[i].fn === fn)
                      listeners.splice(i, 1);
                  else
                      ++i;
          }
      }
      return this;
  };
  
  /**
   * Emits an event by calling its listeners with the specified arguments.
   * @param {string} evt Event name
   * @param {...*} args Arguments
   * @returns {util.EventEmitter} `this`
   */
  EventEmitter.prototype.emit = function emit(evt) {
      var listeners = this._listeners[evt];
      if (listeners) {
          var args = [],
              i = 1;
          for (; i < arguments.length;)
              args.push(arguments[i++]);
          for (i = 0; i < listeners.length;)
              listeners[i].fn.apply(listeners[i++].ctx, args);
      }
      return this;
  };
  
  },{}],4:[function(require,module,exports){
  "use strict";
  
  module.exports = factory(factory);
  
  /**
   * Reads / writes floats / doubles from / to buffers.
   * @name util.float
   * @namespace
   */
  
  /**
   * Writes a 32 bit float to a buffer using little endian byte order.
   * @name util.float.writeFloatLE
   * @function
   * @param {number} val Value to write
   * @param {Uint8Array} buf Target buffer
   * @param {number} pos Target buffer offset
   * @returns {undefined}
   */
  
  /**
   * Writes a 32 bit float to a buffer using big endian byte order.
   * @name util.float.writeFloatBE
   * @function
   * @param {number} val Value to write
   * @param {Uint8Array} buf Target buffer
   * @param {number} pos Target buffer offset
   * @returns {undefined}
   */
  
  /**
   * Reads a 32 bit float from a buffer using little endian byte order.
   * @name util.float.readFloatLE
   * @function
   * @param {Uint8Array} buf Source buffer
   * @param {number} pos Source buffer offset
   * @returns {number} Value read
   */
  
  /**
   * Reads a 32 bit float from a buffer using big endian byte order.
   * @name util.float.readFloatBE
   * @function
   * @param {Uint8Array} buf Source buffer
   * @param {number} pos Source buffer offset
   * @returns {number} Value read
   */
  
  /**
   * Writes a 64 bit double to a buffer using little endian byte order.
   * @name util.float.writeDoubleLE
   * @function
   * @param {number} val Value to write
   * @param {Uint8Array} buf Target buffer
   * @param {number} pos Target buffer offset
   * @returns {undefined}
   */
  
  /**
   * Writes a 64 bit double to a buffer using big endian byte order.
   * @name util.float.writeDoubleBE
   * @function
   * @param {number} val Value to write
   * @param {Uint8Array} buf Target buffer
   * @param {number} pos Target buffer offset
   * @returns {undefined}
   */
  
  /**
   * Reads a 64 bit double from a buffer using little endian byte order.
   * @name util.float.readDoubleLE
   * @function
   * @param {Uint8Array} buf Source buffer
   * @param {number} pos Source buffer offset
   * @returns {number} Value read
   */
  
  /**
   * Reads a 64 bit double from a buffer using big endian byte order.
   * @name util.float.readDoubleBE
   * @function
   * @param {Uint8Array} buf Source buffer
   * @param {number} pos Source buffer offset
   * @returns {number} Value read
   */
  
  // Factory function for the purpose of node-based testing in modified global environments
  function factory(exports) {
  
      // float: typed array
      if (typeof Float32Array !== "undefined") (function() {
  
          var f32 = new Float32Array([ -0 ]),
              f8b = new Uint8Array(f32.buffer),
              le  = f8b[3] === 128;
  
          function writeFloat_f32_cpy(val, buf, pos) {
              f32[0] = val;
              buf[pos    ] = f8b[0];
              buf[pos + 1] = f8b[1];
              buf[pos + 2] = f8b[2];
              buf[pos + 3] = f8b[3];
          }
  
          function writeFloat_f32_rev(val, buf, pos) {
              f32[0] = val;
              buf[pos    ] = f8b[3];
              buf[pos + 1] = f8b[2];
              buf[pos + 2] = f8b[1];
              buf[pos + 3] = f8b[0];
          }
  
          /* istanbul ignore next */
          exports.writeFloatLE = le ? writeFloat_f32_cpy : writeFloat_f32_rev;
          /* istanbul ignore next */
          exports.writeFloatBE = le ? writeFloat_f32_rev : writeFloat_f32_cpy;
  
          function readFloat_f32_cpy(buf, pos) {
              f8b[0] = buf[pos    ];
              f8b[1] = buf[pos + 1];
              f8b[2] = buf[pos + 2];
              f8b[3] = buf[pos + 3];
              return f32[0];
          }
  
          function readFloat_f32_rev(buf, pos) {
              f8b[3] = buf[pos    ];
              f8b[2] = buf[pos + 1];
              f8b[1] = buf[pos + 2];
              f8b[0] = buf[pos + 3];
              return f32[0];
          }
  
          /* istanbul ignore next */
          exports.readFloatLE = le ? readFloat_f32_cpy : readFloat_f32_rev;
          /* istanbul ignore next */
          exports.readFloatBE = le ? readFloat_f32_rev : readFloat_f32_cpy;
  
      // float: ieee754
      })(); else (function() {
  
          function writeFloat_ieee754(writeUint, val, buf, pos) {
              var sign = val < 0 ? 1 : 0;
              if (sign)
                  val = -val;
              if (val === 0)
                  writeUint(1 / val > 0 ? /* positive */ 0 : /* negative 0 */ 2147483648, buf, pos);
              else if (isNaN(val))
                  writeUint(2143289344, buf, pos);
              else if (val > 3.4028234663852886e+38) // +-Infinity
                  writeUint((sign << 31 | 2139095040) >>> 0, buf, pos);
              else if (val < 1.1754943508222875e-38) // denormal
                  writeUint((sign << 31 | Math.round(val / 1.401298464324817e-45)) >>> 0, buf, pos);
              else {
                  var exponent = Math.floor(Math.log(val) / Math.LN2),
                      mantissa = Math.round(val * Math.pow(2, -exponent) * 8388608) & 8388607;
                  writeUint((sign << 31 | exponent + 127 << 23 | mantissa) >>> 0, buf, pos);
              }
          }
  
          exports.writeFloatLE = writeFloat_ieee754.bind(null, writeUintLE);
          exports.writeFloatBE = writeFloat_ieee754.bind(null, writeUintBE);
  
          function readFloat_ieee754(readUint, buf, pos) {
              var uint = readUint(buf, pos),
                  sign = (uint >> 31) * 2 + 1,
                  exponent = uint >>> 23 & 255,
                  mantissa = uint & 8388607;
              return exponent === 255
                  ? mantissa
                  ? NaN
                  : sign * Infinity
                  : exponent === 0 // denormal
                  ? sign * 1.401298464324817e-45 * mantissa
                  : sign * Math.pow(2, exponent - 150) * (mantissa + 8388608);
          }
  
          exports.readFloatLE = readFloat_ieee754.bind(null, readUintLE);
          exports.readFloatBE = readFloat_ieee754.bind(null, readUintBE);
  
      })();
  
      // double: typed array
      if (typeof Float64Array !== "undefined") (function() {
  
          var f64 = new Float64Array([-0]),
              f8b = new Uint8Array(f64.buffer),
              le  = f8b[7] === 128;
  
          function writeDouble_f64_cpy(val, buf, pos) {
              f64[0] = val;
              buf[pos    ] = f8b[0];
              buf[pos + 1] = f8b[1];
              buf[pos + 2] = f8b[2];
              buf[pos + 3] = f8b[3];
              buf[pos + 4] = f8b[4];
              buf[pos + 5] = f8b[5];
              buf[pos + 6] = f8b[6];
              buf[pos + 7] = f8b[7];
          }
  
          function writeDouble_f64_rev(val, buf, pos) {
              f64[0] = val;
              buf[pos    ] = f8b[7];
              buf[pos + 1] = f8b[6];
              buf[pos + 2] = f8b[5];
              buf[pos + 3] = f8b[4];
              buf[pos + 4] = f8b[3];
              buf[pos + 5] = f8b[2];
              buf[pos + 6] = f8b[1];
              buf[pos + 7] = f8b[0];
          }
  
          /* istanbul ignore next */
          exports.writeDoubleLE = le ? writeDouble_f64_cpy : writeDouble_f64_rev;
          /* istanbul ignore next */
          exports.writeDoubleBE = le ? writeDouble_f64_rev : writeDouble_f64_cpy;
  
          function readDouble_f64_cpy(buf, pos) {
              f8b[0] = buf[pos    ];
              f8b[1] = buf[pos + 1];
              f8b[2] = buf[pos + 2];
              f8b[3] = buf[pos + 3];
              f8b[4] = buf[pos + 4];
              f8b[5] = buf[pos + 5];
              f8b[6] = buf[pos + 6];
              f8b[7] = buf[pos + 7];
              return f64[0];
          }
  
          function readDouble_f64_rev(buf, pos) {
              f8b[7] = buf[pos    ];
              f8b[6] = buf[pos + 1];
              f8b[5] = buf[pos + 2];
              f8b[4] = buf[pos + 3];
              f8b[3] = buf[pos + 4];
              f8b[2] = buf[pos + 5];
              f8b[1] = buf[pos + 6];
              f8b[0] = buf[pos + 7];
              return f64[0];
          }
  
          /* istanbul ignore next */
          exports.readDoubleLE = le ? readDouble_f64_cpy : readDouble_f64_rev;
          /* istanbul ignore next */
          exports.readDoubleBE = le ? readDouble_f64_rev : readDouble_f64_cpy;
  
      // double: ieee754
      })(); else (function() {
  
          function writeDouble_ieee754(writeUint, off0, off1, val, buf, pos) {
              var sign = val < 0 ? 1 : 0;
              if (sign)
                  val = -val;
              if (val === 0) {
                  writeUint(0, buf, pos + off0);
                  writeUint(1 / val > 0 ? /* positive */ 0 : /* negative 0 */ 2147483648, buf, pos + off1);
              } else if (isNaN(val)) {
                  writeUint(0, buf, pos + off0);
                  writeUint(2146959360, buf, pos + off1);
              } else if (val > 1.7976931348623157e+308) { // +-Infinity
                  writeUint(0, buf, pos + off0);
                  writeUint((sign << 31 | 2146435072) >>> 0, buf, pos + off1);
              } else {
                  var mantissa;
                  if (val < 2.2250738585072014e-308) { // denormal
                      mantissa = val / 5e-324;
                      writeUint(mantissa >>> 0, buf, pos + off0);
                      writeUint((sign << 31 | mantissa / 4294967296) >>> 0, buf, pos + off1);
                  } else {
                      var exponent = Math.floor(Math.log(val) / Math.LN2);
                      if (exponent === 1024)
                          exponent = 1023;
                      mantissa = val * Math.pow(2, -exponent);
                      writeUint(mantissa * 4503599627370496 >>> 0, buf, pos + off0);
                      writeUint((sign << 31 | exponent + 1023 << 20 | mantissa * 1048576 & 1048575) >>> 0, buf, pos + off1);
                  }
              }
          }
  
          exports.writeDoubleLE = writeDouble_ieee754.bind(null, writeUintLE, 0, 4);
          exports.writeDoubleBE = writeDouble_ieee754.bind(null, writeUintBE, 4, 0);
  
          function readDouble_ieee754(readUint, off0, off1, buf, pos) {
              var lo = readUint(buf, pos + off0),
                  hi = readUint(buf, pos + off1);
              var sign = (hi >> 31) * 2 + 1,
                  exponent = hi >>> 20 & 2047,
                  mantissa = 4294967296 * (hi & 1048575) + lo;
              return exponent === 2047
                  ? mantissa
                  ? NaN
                  : sign * Infinity
                  : exponent === 0 // denormal
                  ? sign * 5e-324 * mantissa
                  : sign * Math.pow(2, exponent - 1075) * (mantissa + 4503599627370496);
          }
  
          exports.readDoubleLE = readDouble_ieee754.bind(null, readUintLE, 0, 4);
          exports.readDoubleBE = readDouble_ieee754.bind(null, readUintBE, 4, 0);
  
      })();
  
      return exports;
  }
  
  // uint helpers
  
  function writeUintLE(val, buf, pos) {
      buf[pos    ] =  val        & 255;
      buf[pos + 1] =  val >>> 8  & 255;
      buf[pos + 2] =  val >>> 16 & 255;
      buf[pos + 3] =  val >>> 24;
  }
  
  function writeUintBE(val, buf, pos) {
      buf[pos    ] =  val >>> 24;
      buf[pos + 1] =  val >>> 16 & 255;
      buf[pos + 2] =  val >>> 8  & 255;
      buf[pos + 3] =  val        & 255;
  }
  
  function readUintLE(buf, pos) {
      return (buf[pos    ]
            | buf[pos + 1] << 8
            | buf[pos + 2] << 16
            | buf[pos + 3] << 24) >>> 0;
  }
  
  function readUintBE(buf, pos) {
      return (buf[pos    ] << 24
            | buf[pos + 1] << 16
            | buf[pos + 2] << 8
            | buf[pos + 3]) >>> 0;
  }
  
  },{}],5:[function(require,module,exports){
  "use strict";
  module.exports = inquire;
  
  /**
   * Requires a module only if available.
   * @memberof util
   * @param {string} moduleName Module to require
   * @returns {?Object} Required module if available and not empty, otherwise `null`
   */
  function inquire(moduleName) {
      try {
          var mod = eval("quire".replace(/^/,"re"))(moduleName); // eslint-disable-line no-eval
          if (mod && (mod.length || Object.keys(mod).length))
              return mod;
      } catch (e) {} // eslint-disable-line no-empty
      return null;
  }
  
  },{}],6:[function(require,module,exports){
  "use strict";
  module.exports = pool;
  
  /**
   * An allocator as used by {@link util.pool}.
   * @typedef PoolAllocator
   * @type {function}
   * @param {number} size Buffer size
   * @returns {Uint8Array} Buffer
   */
  
  /**
   * A slicer as used by {@link util.pool}.
   * @typedef PoolSlicer
   * @type {function}
   * @param {number} start Start offset
   * @param {number} end End offset
   * @returns {Uint8Array} Buffer slice
   * @this {Uint8Array}
   */
  
  /**
   * A general purpose buffer pool.
   * @memberof util
   * @function
   * @param {PoolAllocator} alloc Allocator
   * @param {PoolSlicer} slice Slicer
   * @param {number} [size=8192] Slab size
   * @returns {PoolAllocator} Pooled allocator
   */
  function pool(alloc, slice, size) {
      var SIZE   = size || 8192;
      var MAX    = SIZE >>> 1;
      var slab   = null;
      var offset = SIZE;
      return function pool_alloc(size) {
          if (size < 1 || size > MAX)
              return alloc(size);
          if (offset + size > SIZE) {
              slab = alloc(SIZE);
              offset = 0;
          }
          var buf = slice.call(slab, offset, offset += size);
          if (offset & 7) // align to 32 bit
              offset = (offset | 7) + 1;
          return buf;
      };
  }
  
  },{}],7:[function(require,module,exports){
  "use strict";
  
  /**
   * A minimal UTF8 implementation for number arrays.
   * @memberof util
   * @namespace
   */
  var utf8 = exports;
  
  /**
   * Calculates the UTF8 byte length of a string.
   * @param {string} string String
   * @returns {number} Byte length
   */
  utf8.length = function utf8_length(string) {
      var len = 0,
          c = 0;
      for (var i = 0; i < string.length; ++i) {
          c = string.charCodeAt(i);
          if (c < 128)
              len += 1;
          else if (c < 2048)
              len += 2;
          else if ((c & 0xFC00) === 0xD800 && (string.charCodeAt(i + 1) & 0xFC00) === 0xDC00) {
              ++i;
              len += 4;
          } else
              len += 3;
      }
      return len;
  };
  
  /**
   * Reads UTF8 bytes as a string.
   * @param {Uint8Array} buffer Source buffer
   * @param {number} start Source start
   * @param {number} end Source end
   * @returns {string} String read
   */
  utf8.read = function utf8_read(buffer, start, end) {
      var len = end - start;
      if (len < 1)
          return "";
      var parts = null,
          chunk = [],
          i = 0, // char offset
          t;     // temporary
      while (start < end) {
          t = buffer[start++];
          if (t < 128)
              chunk[i++] = t;
          else if (t > 191 && t < 224)
              chunk[i++] = (t & 31) << 6 | buffer[start++] & 63;
          else if (t > 239 && t < 365) {
              t = ((t & 7) << 18 | (buffer[start++] & 63) << 12 | (buffer[start++] & 63) << 6 | buffer[start++] & 63) - 0x10000;
              chunk[i++] = 0xD800 + (t >> 10);
              chunk[i++] = 0xDC00 + (t & 1023);
          } else
              chunk[i++] = (t & 15) << 12 | (buffer[start++] & 63) << 6 | buffer[start++] & 63;
          if (i > 8191) {
              (parts || (parts = [])).push(String.fromCharCode.apply(String, chunk));
              i = 0;
          }
      }
      if (parts) {
          if (i)
              parts.push(String.fromCharCode.apply(String, chunk.slice(0, i)));
          return parts.join("");
      }
      return String.fromCharCode.apply(String, chunk.slice(0, i));
  };
  
  /**
   * Writes a string as UTF8 bytes.
   * @param {string} string Source string
   * @param {Uint8Array} buffer Destination buffer
   * @param {number} offset Destination offset
   * @returns {number} Bytes written
   */
  utf8.write = function utf8_write(string, buffer, offset) {
      var start = offset,
          c1, // character 1
          c2; // character 2
      for (var i = 0; i < string.length; ++i) {
          c1 = string.charCodeAt(i);
          if (c1 < 128) {
              buffer[offset++] = c1;
          } else if (c1 < 2048) {
              buffer[offset++] = c1 >> 6       | 192;
              buffer[offset++] = c1       & 63 | 128;
          } else if ((c1 & 0xFC00) === 0xD800 && ((c2 = string.charCodeAt(i + 1)) & 0xFC00) === 0xDC00) {
              c1 = 0x10000 + ((c1 & 0x03FF) << 10) + (c2 & 0x03FF);
              ++i;
              buffer[offset++] = c1 >> 18      | 240;
              buffer[offset++] = c1 >> 12 & 63 | 128;
              buffer[offset++] = c1 >> 6  & 63 | 128;
              buffer[offset++] = c1       & 63 | 128;
          } else {
              buffer[offset++] = c1 >> 12      | 224;
              buffer[offset++] = c1 >> 6  & 63 | 128;
              buffer[offset++] = c1       & 63 | 128;
          }
      }
      return offset - start;
  };
  
  },{}],8:[function(require,module,exports){
  // minimal library entry point.
  
  "use strict";
  module.exports = require("./src/index-minimal");
  
  },{"./src/index-minimal":9}],9:[function(require,module,exports){
  "use strict";
  var protobuf = exports;
  
  /**
   * Build type, one of `"full"`, `"light"` or `"minimal"`.
   * @name build
   * @type {string}
   * @const
   */
  protobuf.build = "minimal";
  
  // Serialization
  protobuf.Writer       = require("./writer");
  protobuf.BufferWriter = require("./writer_buffer");
  protobuf.Reader       = require("./reader");
  protobuf.BufferReader = require("./reader_buffer");
  
  // Utility
  protobuf.util         = require("./util/minimal");
  protobuf.rpc          = require("./rpc");
  protobuf.roots        = require("./roots");
  protobuf.configure    = configure;
  
  /* istanbul ignore next */
  /**
   * Reconfigures the library according to the environment.
   * @returns {undefined}
   */
  function configure() {
      protobuf.util._configure();
      protobuf.Writer._configure(protobuf.BufferWriter);
      protobuf.Reader._configure(protobuf.BufferReader);
  }
  
  // Set up buffer utility according to the environment
  configure();
  
  },{"./reader":10,"./reader_buffer":11,"./roots":12,"./rpc":13,"./util/minimal":16,"./writer":17,"./writer_buffer":18}],10:[function(require,module,exports){
  "use strict";
  module.exports = Reader;
  
  var util      = require("./util/minimal");
  
  var BufferReader; // cyclic
  
  var LongBits  = util.LongBits,
      utf8      = util.utf8;
  
  /* istanbul ignore next */
  function indexOutOfRange(reader, writeLength) {
      return RangeError("index out of range: " + reader.pos + " + " + (writeLength || 1) + " > " + reader.len);
  }
  
  /**
   * Constructs a new reader instance using the specified buffer.
   * @classdesc Wire format reader using `Uint8Array` if available, otherwise `Array`.
   * @constructor
   * @param {Uint8Array} buffer Buffer to read from
   */
  function Reader(buffer) {
  
      /**
       * Read buffer.
       * @type {Uint8Array}
       */
      this.buf = buffer;
  
      /**
       * Read buffer position.
       * @type {number}
       */
      this.pos = 0;
  
      /**
       * Read buffer length.
       * @type {number}
       */
      this.len = buffer.length;
  }
  
  var create_array = typeof Uint8Array !== "undefined"
      ? function create_typed_array(buffer) {
          if (buffer instanceof Uint8Array || Array.isArray(buffer))
              return new Reader(buffer);
          throw Error("illegal buffer");
      }
      /* istanbul ignore next */
      : function create_array(buffer) {
          if (Array.isArray(buffer))
              return new Reader(buffer);
          throw Error("illegal buffer");
      };
  
  var create = function create() {
      return util.Buffer
          ? function create_buffer_setup(buffer) {
              return (Reader.create = function create_buffer(buffer) {
                  return util.Buffer.isBuffer(buffer)
                      ? new BufferReader(buffer)
                      /* istanbul ignore next */
                      : create_array(buffer);
              })(buffer);
          }
          /* istanbul ignore next */
          : create_array;
  };
  
  /**
   * Creates a new reader using the specified buffer.
   * @function
   * @param {Uint8Array|Buffer} buffer Buffer to read from
   * @returns {Reader|BufferReader} A {@link BufferReader} if `buffer` is a Buffer, otherwise a {@link Reader}
   * @throws {Error} If `buffer` is not a valid buffer
   */
  Reader.create = create();
  
  Reader.prototype._slice = util.Array.prototype.subarray || /* istanbul ignore next */ util.Array.prototype.slice;
  
  /**
   * Reads a varint as an unsigned 32 bit value.
   * @function
   * @returns {number} Value read
   */
  Reader.prototype.uint32 = (function read_uint32_setup() {
      var value = 4294967295; // optimizer type-hint, tends to deopt otherwise (?!)
      return function read_uint32() {
          value = (         this.buf[this.pos] & 127       ) >>> 0; if (this.buf[this.pos++] < 128) return value;
          value = (value | (this.buf[this.pos] & 127) <<  7) >>> 0; if (this.buf[this.pos++] < 128) return value;
          value = (value | (this.buf[this.pos] & 127) << 14) >>> 0; if (this.buf[this.pos++] < 128) return value;
          value = (value | (this.buf[this.pos] & 127) << 21) >>> 0; if (this.buf[this.pos++] < 128) return value;
          value = (value | (this.buf[this.pos] &  15) << 28) >>> 0; if (this.buf[this.pos++] < 128) return value;
  
          /* istanbul ignore if */
          if ((this.pos += 5) > this.len) {
              this.pos = this.len;
              throw indexOutOfRange(this, 10);
          }
          return value;
      };
  })();
  
  /**
   * Reads a varint as a signed 32 bit value.
   * @returns {number} Value read
   */
  Reader.prototype.int32 = function read_int32() {
      return this.uint32() | 0;
  };
  
  /**
   * Reads a zig-zag encoded varint as a signed 32 bit value.
   * @returns {number} Value read
   */
  Reader.prototype.sint32 = function read_sint32() {
      var value = this.uint32();
      return value >>> 1 ^ -(value & 1) | 0;
  };
  
  /* eslint-disable no-invalid-this */
  
  function readLongVarint() {
      // tends to deopt with local vars for octet etc.
      var bits = new LongBits(0, 0);
      var i = 0;
      if (this.len - this.pos > 4) { // fast route (lo)
          for (; i < 4; ++i) {
              // 1st..4th
              bits.lo = (bits.lo | (this.buf[this.pos] & 127) << i * 7) >>> 0;
              if (this.buf[this.pos++] < 128)
                  return bits;
          }
          // 5th
          bits.lo = (bits.lo | (this.buf[this.pos] & 127) << 28) >>> 0;
          bits.hi = (bits.hi | (this.buf[this.pos] & 127) >>  4) >>> 0;
          if (this.buf[this.pos++] < 128)
              return bits;
          i = 0;
      } else {
          for (; i < 3; ++i) {
              /* istanbul ignore if */
              if (this.pos >= this.len)
                  throw indexOutOfRange(this);
              // 1st..3th
              bits.lo = (bits.lo | (this.buf[this.pos] & 127) << i * 7) >>> 0;
              if (this.buf[this.pos++] < 128)
                  return bits;
          }
          // 4th
          bits.lo = (bits.lo | (this.buf[this.pos++] & 127) << i * 7) >>> 0;
          return bits;
      }
      if (this.len - this.pos > 4) { // fast route (hi)
          for (; i < 5; ++i) {
              // 6th..10th
              bits.hi = (bits.hi | (this.buf[this.pos] & 127) << i * 7 + 3) >>> 0;
              if (this.buf[this.pos++] < 128)
                  return bits;
          }
      } else {
          for (; i < 5; ++i) {
              /* istanbul ignore if */
              if (this.pos >= this.len)
                  throw indexOutOfRange(this);
              // 6th..10th
              bits.hi = (bits.hi | (this.buf[this.pos] & 127) << i * 7 + 3) >>> 0;
              if (this.buf[this.pos++] < 128)
                  return bits;
          }
      }
      /* istanbul ignore next */
      throw Error("invalid varint encoding");
  }
  
  /* eslint-enable no-invalid-this */
  
  /**
   * Reads a varint as a signed 64 bit value.
   * @name Reader#int64
   * @function
   * @returns {Long} Value read
   */
  
  /**
   * Reads a varint as an unsigned 64 bit value.
   * @name Reader#uint64
   * @function
   * @returns {Long} Value read
   */
  
  /**
   * Reads a zig-zag encoded varint as a signed 64 bit value.
   * @name Reader#sint64
   * @function
   * @returns {Long} Value read
   */
  
  /**
   * Reads a varint as a boolean.
   * @returns {boolean} Value read
   */
  Reader.prototype.bool = function read_bool() {
      return this.uint32() !== 0;
  };
  
  function readFixed32_end(buf, end) { // note that this uses `end`, not `pos`
      return (buf[end - 4]
            | buf[end - 3] << 8
            | buf[end - 2] << 16
            | buf[end - 1] << 24) >>> 0;
  }
  
  /**
   * Reads fixed 32 bits as an unsigned 32 bit integer.
   * @returns {number} Value read
   */
  Reader.prototype.fixed32 = function read_fixed32() {
  
      /* istanbul ignore if */
      if (this.pos + 4 > this.len)
          throw indexOutOfRange(this, 4);
  
      return readFixed32_end(this.buf, this.pos += 4);
  };
  
  /**
   * Reads fixed 32 bits as a signed 32 bit integer.
   * @returns {number} Value read
   */
  Reader.prototype.sfixed32 = function read_sfixed32() {
  
      /* istanbul ignore if */
      if (this.pos + 4 > this.len)
          throw indexOutOfRange(this, 4);
  
      return readFixed32_end(this.buf, this.pos += 4) | 0;
  };
  
  /* eslint-disable no-invalid-this */
  
  function readFixed64(/* this: Reader */) {
  
      /* istanbul ignore if */
      if (this.pos + 8 > this.len)
          throw indexOutOfRange(this, 8);
  
      return new LongBits(readFixed32_end(this.buf, this.pos += 4), readFixed32_end(this.buf, this.pos += 4));
  }
  
  /* eslint-enable no-invalid-this */
  
  /**
   * Reads fixed 64 bits.
   * @name Reader#fixed64
   * @function
   * @returns {Long} Value read
   */
  
  /**
   * Reads zig-zag encoded fixed 64 bits.
   * @name Reader#sfixed64
   * @function
   * @returns {Long} Value read
   */
  
  /**
   * Reads a float (32 bit) as a number.
   * @function
   * @returns {number} Value read
   */
  Reader.prototype.float = function read_float() {
  
      /* istanbul ignore if */
      if (this.pos + 4 > this.len)
          throw indexOutOfRange(this, 4);
  
      var value = util.float.readFloatLE(this.buf, this.pos);
      this.pos += 4;
      return value;
  };
  
  /**
   * Reads a double (64 bit float) as a number.
   * @function
   * @returns {number} Value read
   */
  Reader.prototype.double = function read_double() {
  
      /* istanbul ignore if */
      if (this.pos + 8 > this.len)
          throw indexOutOfRange(this, 4);
  
      var value = util.float.readDoubleLE(this.buf, this.pos);
      this.pos += 8;
      return value;
  };
  
  /**
   * Reads a sequence of bytes preceeded by its length as a varint.
   * @returns {Uint8Array} Value read
   */
  Reader.prototype.bytes = function read_bytes() {
      var length = this.uint32(),
          start  = this.pos,
          end    = this.pos + length;
  
      /* istanbul ignore if */
      if (end > this.len)
          throw indexOutOfRange(this, length);
  
      this.pos += length;
      if (Array.isArray(this.buf)) // plain array
          return this.buf.slice(start, end);
  
      if (start === end) { // fix for IE 10/Win8 and others' subarray returning array of size 1
          var nativeBuffer = util.Buffer;
          return nativeBuffer
              ? nativeBuffer.alloc(0)
              : new this.buf.constructor(0);
      }
      return this._slice.call(this.buf, start, end);
  };
  
  /**
   * Reads a string preceeded by its byte length as a varint.
   * @returns {string} Value read
   */
  Reader.prototype.string = function read_string() {
      var bytes = this.bytes();
      return utf8.read(bytes, 0, bytes.length);
  };
  
  /**
   * Skips the specified number of bytes if specified, otherwise skips a varint.
   * @param {number} [length] Length if known, otherwise a varint is assumed
   * @returns {Reader} `this`
   */
  Reader.prototype.skip = function skip(length) {
      if (typeof length === "number") {
          /* istanbul ignore if */
          if (this.pos + length > this.len)
              throw indexOutOfRange(this, length);
          this.pos += length;
      } else {
          do {
              /* istanbul ignore if */
              if (this.pos >= this.len)
                  throw indexOutOfRange(this);
          } while (this.buf[this.pos++] & 128);
      }
      return this;
  };
  
  /**
   * Skips the next element of the specified wire type.
   * @param {number} wireType Wire type received
   * @returns {Reader} `this`
   */
  Reader.prototype.skipType = function(wireType) {
      switch (wireType) {
          case 0:
              this.skip();
              break;
          case 1:
              this.skip(8);
              break;
          case 2:
              this.skip(this.uint32());
              break;
          case 3:
              while ((wireType = this.uint32() & 7) !== 4) {
                  this.skipType(wireType);
              }
              break;
          case 5:
              this.skip(4);
              break;
  
          /* istanbul ignore next */
          default:
              throw Error("invalid wire type " + wireType + " at offset " + this.pos);
      }
      return this;
  };
  
  Reader._configure = function(BufferReader_) {
      BufferReader = BufferReader_;
      Reader.create = create();
      BufferReader._configure();
  
      var fn = util.Long ? "toLong" : /* istanbul ignore next */ "toNumber";
      util.merge(Reader.prototype, {
  
          int64: function read_int64() {
              return readLongVarint.call(this)[fn](false);
          },
  
          uint64: function read_uint64() {
              return readLongVarint.call(this)[fn](true);
          },
  
          sint64: function read_sint64() {
              return readLongVarint.call(this).zzDecode()[fn](false);
          },
  
          fixed64: function read_fixed64() {
              return readFixed64.call(this)[fn](true);
          },
  
          sfixed64: function read_sfixed64() {
              return readFixed64.call(this)[fn](false);
          }
  
      });
  };
  
  },{"./util/minimal":16}],11:[function(require,module,exports){
  "use strict";
  module.exports = BufferReader;
  
  // extends Reader
  var Reader = require("./reader");
  (BufferReader.prototype = Object.create(Reader.prototype)).constructor = BufferReader;
  
  var util = require("./util/minimal");
  
  /**
   * Constructs a new buffer reader instance.
   * @classdesc Wire format reader using node buffers.
   * @extends Reader
   * @constructor
   * @param {Buffer} buffer Buffer to read from
   */
  function BufferReader(buffer) {
      Reader.call(this, buffer);
  
      /**
       * Read buffer.
       * @name BufferReader#buf
       * @type {Buffer}
       */
  }
  
  BufferReader._configure = function () {
      /* istanbul ignore else */
      if (util.Buffer)
          BufferReader.prototype._slice = util.Buffer.prototype.slice;
  };
  
  
  /**
   * @override
   */
  BufferReader.prototype.string = function read_string_buffer() {
      var len = this.uint32(); // modifies pos
      return this.buf.utf8Slice
          ? this.buf.utf8Slice(this.pos, this.pos = Math.min(this.pos + len, this.len))
          : this.buf.toString("utf-8", this.pos, this.pos = Math.min(this.pos + len, this.len));
  };
  
  /**
   * Reads a sequence of bytes preceeded by its length as a varint.
   * @name BufferReader#bytes
   * @function
   * @returns {Buffer} Value read
   */
  
  BufferReader._configure();
  
  },{"./reader":10,"./util/minimal":16}],12:[function(require,module,exports){
  "use strict";
  module.exports = {};
  
  /**
   * Named roots.
   * This is where pbjs stores generated structures (the option `-r, --root` specifies a name).
   * Can also be used manually to make roots available across modules.
   * @name roots
   * @type {Object.<string,Root>}
   * @example
   * // pbjs -r myroot -o compiled.js ...
   *
   * // in another module:
   * require("./compiled.js");
   *
   * // in any subsequent module:
   * var root = protobuf.roots["myroot"];
   */
  
  },{}],13:[function(require,module,exports){
  "use strict";
  
  /**
   * Streaming RPC helpers.
   * @namespace
   */
  var rpc = exports;
  
  /**
   * RPC implementation passed to {@link Service#create} performing a service request on network level, i.e. by utilizing http requests or websockets.
   * @typedef RPCImpl
   * @type {function}
   * @param {Method|rpc.ServiceMethod<Message<{}>,Message<{}>>} method Reflected or static method being called
   * @param {Uint8Array} requestData Request data
   * @param {RPCImplCallback} callback Callback function
   * @returns {undefined}
   * @example
   * function rpcImpl(method, requestData, callback) {
   *     if (protobuf.util.lcFirst(method.name) !== "myMethod") // compatible with static code
   *         throw Error("no such method");
   *     asynchronouslyObtainAResponse(requestData, function(err, responseData) {
   *         callback(err, responseData);
   *     });
   * }
   */
  
  /**
   * Node-style callback as used by {@link RPCImpl}.
   * @typedef RPCImplCallback
   * @type {function}
   * @param {Error|null} error Error, if any, otherwise `null`
   * @param {Uint8Array|null} [response] Response data or `null` to signal end of stream, if there hasn't been an error
   * @returns {undefined}
   */
  
  rpc.Service = require("./rpc/service");
  
  },{"./rpc/service":14}],14:[function(require,module,exports){
  "use strict";
  module.exports = Service;
  
  var util = require("../util/minimal");
  
  // Extends EventEmitter
  (Service.prototype = Object.create(util.EventEmitter.prototype)).constructor = Service;
  
  /**
   * A service method callback as used by {@link rpc.ServiceMethod|ServiceMethod}.
   *
   * Differs from {@link RPCImplCallback} in that it is an actual callback of a service method which may not return `response = null`.
   * @typedef rpc.ServiceMethodCallback
   * @template TRes extends Message<TRes>
   * @type {function}
   * @param {Error|null} error Error, if any
   * @param {TRes} [response] Response message
   * @returns {undefined}
   */
  
  /**
   * A service method part of a {@link rpc.Service} as created by {@link Service.create}.
   * @typedef rpc.ServiceMethod
   * @template TReq extends Message<TReq>
   * @template TRes extends Message<TRes>
   * @type {function}
   * @param {TReq|Properties<TReq>} request Request message or plain object
   * @param {rpc.ServiceMethodCallback<TRes>} [callback] Node-style callback called with the error, if any, and the response message
   * @returns {Promise<Message<TRes>>} Promise if `callback` has been omitted, otherwise `undefined`
   */
  
  /**
   * Constructs a new RPC service instance.
   * @classdesc An RPC service as returned by {@link Service#create}.
   * @exports rpc.Service
   * @extends util.EventEmitter
   * @constructor
   * @param {RPCImpl} rpcImpl RPC implementation
   * @param {boolean} [requestDelimited=false] Whether requests are length-delimited
   * @param {boolean} [responseDelimited=false] Whether responses are length-delimited
   */
  function Service(rpcImpl, requestDelimited, responseDelimited) {
  
      if (typeof rpcImpl !== "function")
          throw TypeError("rpcImpl must be a function");
  
      util.EventEmitter.call(this);
  
      /**
       * RPC implementation. Becomes `null` once the service is ended.
       * @type {RPCImpl|null}
       */
      this.rpcImpl = rpcImpl;
  
      /**
       * Whether requests are length-delimited.
       * @type {boolean}
       */
      this.requestDelimited = Boolean(requestDelimited);
  
      /**
       * Whether responses are length-delimited.
       * @type {boolean}
       */
      this.responseDelimited = Boolean(responseDelimited);
  }
  
  /**
   * Calls a service method through {@link rpc.Service#rpcImpl|rpcImpl}.
   * @param {Method|rpc.ServiceMethod<TReq,TRes>} method Reflected or static method
   * @param {Constructor<TReq>} requestCtor Request constructor
   * @param {Constructor<TRes>} responseCtor Response constructor
   * @param {TReq|Properties<TReq>} request Request message or plain object
   * @param {rpc.ServiceMethodCallback<TRes>} callback Service callback
   * @returns {undefined}
   * @template TReq extends Message<TReq>
   * @template TRes extends Message<TRes>
   */
  Service.prototype.rpcCall = function rpcCall(method, requestCtor, responseCtor, request, callback) {
  
      if (!request)
          throw TypeError("request must be specified");
  
      var self = this;
      if (!callback)
          return util.asPromise(rpcCall, self, method, requestCtor, responseCtor, request);
  
      if (!self.rpcImpl) {
          setTimeout(function() { callback(Error("already ended")); }, 0);
          return undefined;
      }
  
      try {
          return self.rpcImpl(
              method,
              requestCtor[self.requestDelimited ? "encodeDelimited" : "encode"](request).finish(),
              function rpcCallback(err, response) {
  
                  if (err) {
                      self.emit("error", err, method);
                      return callback(err);
                  }
  
                  if (response === null) {
                      self.end(/* endedByRPC */ true);
                      return undefined;
                  }
  
                  if (!(response instanceof responseCtor)) {
                      try {
                          response = responseCtor[self.responseDelimited ? "decodeDelimited" : "decode"](response);
                      } catch (err) {
                          self.emit("error", err, method);
                          return callback(err);
                      }
                  }
  
                  self.emit("data", response, method);
                  return callback(null, response);
              }
          );
      } catch (err) {
          self.emit("error", err, method);
          setTimeout(function() { callback(err); }, 0);
          return undefined;
      }
  };
  
  /**
   * Ends this service and emits the `end` event.
   * @param {boolean} [endedByRPC=false] Whether the service has been ended by the RPC implementation.
   * @returns {rpc.Service} `this`
   */
  Service.prototype.end = function end(endedByRPC) {
      if (this.rpcImpl) {
          if (!endedByRPC) // signal end to rpcImpl
              this.rpcImpl(null, null, null);
          this.rpcImpl = null;
          this.emit("end").off();
      }
      return this;
  };
  
  },{"../util/minimal":16}],15:[function(require,module,exports){
  "use strict";
  module.exports = LongBits;
  
  var util = require("../util/minimal");
  
  /**
   * Constructs new long bits.
   * @classdesc Helper class for working with the low and high bits of a 64 bit value.
   * @memberof util
   * @constructor
   * @param {number} lo Low 32 bits, unsigned
   * @param {number} hi High 32 bits, unsigned
   */
  function LongBits(lo, hi) {
  
      // note that the casts below are theoretically unnecessary as of today, but older statically
      // generated converter code might still call the ctor with signed 32bits. kept for compat.
  
      /**
       * Low bits.
       * @type {number}
       */
      this.lo = lo >>> 0;
  
      /**
       * High bits.
       * @type {number}
       */
      this.hi = hi >>> 0;
  }
  
  /**
   * Zero bits.
   * @memberof util.LongBits
   * @type {util.LongBits}
   */
  var zero = LongBits.zero = new LongBits(0, 0);
  
  zero.toNumber = function() { return 0; };
  zero.zzEncode = zero.zzDecode = function() { return this; };
  zero.length = function() { return 1; };
  
  /**
   * Zero hash.
   * @memberof util.LongBits
   * @type {string}
   */
  var zeroHash = LongBits.zeroHash = "\0\0\0\0\0\0\0\0";
  
  /**
   * Constructs new long bits from the specified number.
   * @param {number} value Value
   * @returns {util.LongBits} Instance
   */
  LongBits.fromNumber = function fromNumber(value) {
      if (value === 0)
          return zero;
      var sign = value < 0;
      if (sign)
          value = -value;
      var lo = value >>> 0,
          hi = (value - lo) / 4294967296 >>> 0;
      if (sign) {
          hi = ~hi >>> 0;
          lo = ~lo >>> 0;
          if (++lo > 4294967295) {
              lo = 0;
              if (++hi > 4294967295)
                  hi = 0;
          }
      }
      return new LongBits(lo, hi);
  };
  
  /**
   * Constructs new long bits from a number, long or string.
   * @param {Long|number|string} value Value
   * @returns {util.LongBits} Instance
   */
  LongBits.from = function from(value) {
      if (typeof value === "number")
          return LongBits.fromNumber(value);
      if (util.isString(value)) {
          /* istanbul ignore else */
          if (util.Long)
              value = util.Long.fromString(value);
          else
              return LongBits.fromNumber(parseInt(value, 10));
      }
      return value.low || value.high ? new LongBits(value.low >>> 0, value.high >>> 0) : zero;
  };
  
  /**
   * Converts this long bits to a possibly unsafe JavaScript number.
   * @param {boolean} [unsigned=false] Whether unsigned or not
   * @returns {number} Possibly unsafe number
   */
  LongBits.prototype.toNumber = function toNumber(unsigned) {
      if (!unsigned && this.hi >>> 31) {
          var lo = ~this.lo + 1 >>> 0,
              hi = ~this.hi     >>> 0;
          if (!lo)
              hi = hi + 1 >>> 0;
          return -(lo + hi * 4294967296);
      }
      return this.lo + this.hi * 4294967296;
  };
  
  /**
   * Converts this long bits to a long.
   * @param {boolean} [unsigned=false] Whether unsigned or not
   * @returns {Long} Long
   */
  LongBits.prototype.toLong = function toLong(unsigned) {
      return util.Long
          ? new util.Long(this.lo | 0, this.hi | 0, Boolean(unsigned))
          /* istanbul ignore next */
          : { low: this.lo | 0, high: this.hi | 0, unsigned: Boolean(unsigned) };
  };
  
  var charCodeAt = String.prototype.charCodeAt;
  
  /**
   * Constructs new long bits from the specified 8 characters long hash.
   * @param {string} hash Hash
   * @returns {util.LongBits} Bits
   */
  LongBits.fromHash = function fromHash(hash) {
      if (hash === zeroHash)
          return zero;
      return new LongBits(
          ( charCodeAt.call(hash, 0)
          | charCodeAt.call(hash, 1) << 8
          | charCodeAt.call(hash, 2) << 16
          | charCodeAt.call(hash, 3) << 24) >>> 0
      ,
          ( charCodeAt.call(hash, 4)
          | charCodeAt.call(hash, 5) << 8
          | charCodeAt.call(hash, 6) << 16
          | charCodeAt.call(hash, 7) << 24) >>> 0
      );
  };
  
  /**
   * Converts this long bits to a 8 characters long hash.
   * @returns {string} Hash
   */
  LongBits.prototype.toHash = function toHash() {
      return String.fromCharCode(
          this.lo        & 255,
          this.lo >>> 8  & 255,
          this.lo >>> 16 & 255,
          this.lo >>> 24      ,
          this.hi        & 255,
          this.hi >>> 8  & 255,
          this.hi >>> 16 & 255,
          this.hi >>> 24
      );
  };
  
  /**
   * Zig-zag encodes this long bits.
   * @returns {util.LongBits} `this`
   */
  LongBits.prototype.zzEncode = function zzEncode() {
      var mask =   this.hi >> 31;
      this.hi  = ((this.hi << 1 | this.lo >>> 31) ^ mask) >>> 0;
      this.lo  = ( this.lo << 1                   ^ mask) >>> 0;
      return this;
  };
  
  /**
   * Zig-zag decodes this long bits.
   * @returns {util.LongBits} `this`
   */
  LongBits.prototype.zzDecode = function zzDecode() {
      var mask = -(this.lo & 1);
      this.lo  = ((this.lo >>> 1 | this.hi << 31) ^ mask) >>> 0;
      this.hi  = ( this.hi >>> 1                  ^ mask) >>> 0;
      return this;
  };
  
  /**
   * Calculates the length of this longbits when encoded as a varint.
   * @returns {number} Length
   */
  LongBits.prototype.length = function length() {
      var part0 =  this.lo,
          part1 = (this.lo >>> 28 | this.hi << 4) >>> 0,
          part2 =  this.hi >>> 24;
      return part2 === 0
           ? part1 === 0
             ? part0 < 16384
               ? part0 < 128 ? 1 : 2
               : part0 < 2097152 ? 3 : 4
             : part1 < 16384
               ? part1 < 128 ? 5 : 6
               : part1 < 2097152 ? 7 : 8
           : part2 < 128 ? 9 : 10;
  };
  
  },{"../util/minimal":16}],16:[function(require,module,exports){
  (function (global){(function (){
  "use strict";
  var util = exports;
  
  // used to return a Promise where callback is omitted
  util.asPromise = require("@protobufjs/aspromise");
  
  // converts to / from base64 encoded strings
  util.base64 = require("@protobufjs/base64");
  
  // base class of rpc.Service
  util.EventEmitter = require("@protobufjs/eventemitter");
  
  // float handling accross browsers
  util.float = require("@protobufjs/float");
  
  // requires modules optionally and hides the call from bundlers
  util.inquire = require("@protobufjs/inquire");
  
  // converts to / from utf8 encoded strings
  util.utf8 = require("@protobufjs/utf8");
  
  // provides a node-like buffer pool in the browser
  util.pool = require("@protobufjs/pool");
  
  // utility to work with the low and high bits of a 64 bit value
  util.LongBits = require("./longbits");
  
  /**
   * Whether running within node or not.
   * @memberof util
   * @type {boolean}
   */
  util.isNode = Boolean(typeof global !== "undefined"
                     && global
                     && global.process
                     && global.process.versions
                     && global.process.versions.node);
  
  /**
   * Global object reference.
   * @memberof util
   * @type {Object}
   */
  util.global = util.isNode && global
             || typeof window !== "undefined" && window
             || typeof self   !== "undefined" && self
             || this; // eslint-disable-line no-invalid-this
  
  /**
   * An immuable empty array.
   * @memberof util
   * @type {Array.<*>}
   * @const
   */
  util.emptyArray = Object.freeze ? Object.freeze([]) : /* istanbul ignore next */ []; // used on prototypes
  
  /**
   * An immutable empty object.
   * @type {Object}
   * @const
   */
  util.emptyObject = Object.freeze ? Object.freeze({}) : /* istanbul ignore next */ {}; // used on prototypes
  
  /**
   * Tests if the specified value is an integer.
   * @function
   * @param {*} value Value to test
   * @returns {boolean} `true` if the value is an integer
   */
  util.isInteger = Number.isInteger || /* istanbul ignore next */ function isInteger(value) {
      return typeof value === "number" && isFinite(value) && Math.floor(value) === value;
  };
  
  /**
   * Tests if the specified value is a string.
   * @param {*} value Value to test
   * @returns {boolean} `true` if the value is a string
   */
  util.isString = function isString(value) {
      return typeof value === "string" || value instanceof String;
  };
  
  /**
   * Tests if the specified value is a non-null object.
   * @param {*} value Value to test
   * @returns {boolean} `true` if the value is a non-null object
   */
  util.isObject = function isObject(value) {
      return value && typeof value === "object";
  };
  
  /**
   * Checks if a property on a message is considered to be present.
   * This is an alias of {@link util.isSet}.
   * @function
   * @param {Object} obj Plain object or message instance
   * @param {string} prop Property name
   * @returns {boolean} `true` if considered to be present, otherwise `false`
   */
  util.isset =
  
  /**
   * Checks if a property on a message is considered to be present.
   * @param {Object} obj Plain object or message instance
   * @param {string} prop Property name
   * @returns {boolean} `true` if considered to be present, otherwise `false`
   */
  util.isSet = function isSet(obj, prop) {
      var value = obj[prop];
      if (value != null && obj.hasOwnProperty(prop)) // eslint-disable-line eqeqeq, no-prototype-builtins
          return typeof value !== "object" || (Array.isArray(value) ? value.length : Object.keys(value).length) > 0;
      return false;
  };
  
  /**
   * Any compatible Buffer instance.
   * This is a minimal stand-alone definition of a Buffer instance. The actual type is that exported by node's typings.
   * @interface Buffer
   * @extends Uint8Array
   */
  
  /**
   * Node's Buffer class if available.
   * @type {Constructor<Buffer>}
   */
  util.Buffer = (function() {
      try {
          var Buffer = util.inquire("buffer").Buffer;
          // refuse to use non-node buffers if not explicitly assigned (perf reasons):
          return Buffer.prototype.utf8Write ? Buffer : /* istanbul ignore next */ null;
      } catch (e) {
          /* istanbul ignore next */
          return null;
      }
  })();
  
  // Internal alias of or polyfull for Buffer.from.
  util._Buffer_from = null;
  
  // Internal alias of or polyfill for Buffer.allocUnsafe.
  util._Buffer_allocUnsafe = null;
  
  /**
   * Creates a new buffer of whatever type supported by the environment.
   * @param {number|number[]} [sizeOrArray=0] Buffer size or number array
   * @returns {Uint8Array|Buffer} Buffer
   */
  util.newBuffer = function newBuffer(sizeOrArray) {
      /* istanbul ignore next */
      return typeof sizeOrArray === "number"
          ? util.Buffer
              ? util._Buffer_allocUnsafe(sizeOrArray)
              : new util.Array(sizeOrArray)
          : util.Buffer
              ? util._Buffer_from(sizeOrArray)
              : typeof Uint8Array === "undefined"
                  ? sizeOrArray
                  : new Uint8Array(sizeOrArray);
  };
  
  /**
   * Array implementation used in the browser. `Uint8Array` if supported, otherwise `Array`.
   * @type {Constructor<Uint8Array>}
   */
  util.Array = typeof Uint8Array !== "undefined" ? Uint8Array /* istanbul ignore next */ : Array;
  
  /**
   * Any compatible Long instance.
   * This is a minimal stand-alone definition of a Long instance. The actual type is that exported by long.js.
   * @interface Long
   * @property {number} low Low bits
   * @property {number} high High bits
   * @property {boolean} unsigned Whether unsigned or not
   */
  
  /**
   * Long.js's Long class if available.
   * @type {Constructor<Long>}
   */
  util.Long = /* istanbul ignore next */ util.global.dcodeIO && /* istanbul ignore next */ util.global.dcodeIO.Long
           || /* istanbul ignore next */ util.global.Long
           || util.inquire("long");
  
  /**
   * Regular expression used to verify 2 bit (`bool`) map keys.
   * @type {RegExp}
   * @const
   */
  util.key2Re = /^true|false|0|1$/;
  
  /**
   * Regular expression used to verify 32 bit (`int32` etc.) map keys.
   * @type {RegExp}
   * @const
   */
  util.key32Re = /^-?(?:0|[1-9][0-9]*)$/;
  
  /**
   * Regular expression used to verify 64 bit (`int64` etc.) map keys.
   * @type {RegExp}
   * @const
   */
  util.key64Re = /^(?:[\\x00-\\xff]{8}|-?(?:0|[1-9][0-9]*))$/;
  
  /**
   * Converts a number or long to an 8 characters long hash string.
   * @param {Long|number} value Value to convert
   * @returns {string} Hash
   */
  util.longToHash = function longToHash(value) {
      return value
          ? util.LongBits.from(value).toHash()
          : util.LongBits.zeroHash;
  };
  
  /**
   * Converts an 8 characters long hash string to a long or number.
   * @param {string} hash Hash
   * @param {boolean} [unsigned=false] Whether unsigned or not
   * @returns {Long|number} Original value
   */
  util.longFromHash = function longFromHash(hash, unsigned) {
      var bits = util.LongBits.fromHash(hash);
      if (util.Long)
          return util.Long.fromBits(bits.lo, bits.hi, unsigned);
      return bits.toNumber(Boolean(unsigned));
  };
  
  /**
   * Merges the properties of the source object into the destination object.
   * @memberof util
   * @param {Object.<string,*>} dst Destination object
   * @param {Object.<string,*>} src Source object
   * @param {boolean} [ifNotSet=false] Merges only if the key is not already set
   * @returns {Object.<string,*>} Destination object
   */
  function merge(dst, src, ifNotSet) { // used by converters
      for (var keys = Object.keys(src), i = 0; i < keys.length; ++i)
          if (dst[keys[i]] === undefined || !ifNotSet)
              dst[keys[i]] = src[keys[i]];
      return dst;
  }
  
  util.merge = merge;
  
  /**
   * Converts the first character of a string to lower case.
   * @param {string} str String to convert
   * @returns {string} Converted string
   */
  util.lcFirst = function lcFirst(str) {
      return str.charAt(0).toLowerCase() + str.substring(1);
  };
  
  /**
   * Creates a custom error constructor.
   * @memberof util
   * @param {string} name Error name
   * @returns {Constructor<Error>} Custom error constructor
   */
  function newError(name) {
  
      function CustomError(message, properties) {
  
          if (!(this instanceof CustomError))
              return new CustomError(message, properties);
  
          // Error.call(this, message);
          // ^ just returns a new error instance because the ctor can be called as a function
  
          Object.defineProperty(this, "message", { get: function() { return message; } });
  
          /* istanbul ignore next */
          if (Error.captureStackTrace) // node
              Error.captureStackTrace(this, CustomError);
          else
              Object.defineProperty(this, "stack", { value: new Error().stack || "" });
  
          if (properties)
              merge(this, properties);
      }
  
      CustomError.prototype = Object.create(Error.prototype, {
          constructor: {
              value: CustomError,
              writable: true,
              enumerable: false,
              configurable: true,
          },
          name: {
              get: function get() { return name; },
              set: undefined,
              enumerable: false,
              // configurable: false would accurately preserve the behavior of
              // the original, but I'm guessing that was not intentional.
              // For an actual error subclass, this property would
              // be configurable.
              configurable: true,
          },
          toString: {
              value: function value() { return this.name + ": " + this.message; },
              writable: true,
              enumerable: false,
              configurable: true,
          },
      });
  
      return CustomError;
  }
  
  util.newError = newError;
  
  /**
   * Constructs a new protocol error.
   * @classdesc Error subclass indicating a protocol specifc error.
   * @memberof util
   * @extends Error
   * @template T extends Message<T>
   * @constructor
   * @param {string} message Error message
   * @param {Object.<string,*>} [properties] Additional properties
   * @example
   * try {
   *     MyMessage.decode(someBuffer); // throws if required fields are missing
   * } catch (e) {
   *     if (e instanceof ProtocolError && e.instance)
   *         console.log("decoded so far: " + JSON.stringify(e.instance));
   * }
   */
  util.ProtocolError = newError("ProtocolError");
  
  /**
   * So far decoded message instance.
   * @name util.ProtocolError#instance
   * @type {Message<T>}
   */
  
  /**
   * A OneOf getter as returned by {@link util.oneOfGetter}.
   * @typedef OneOfGetter
   * @type {function}
   * @returns {string|undefined} Set field name, if any
   */
  
  /**
   * Builds a getter for a oneof's present field name.
   * @param {string[]} fieldNames Field names
   * @returns {OneOfGetter} Unbound getter
   */
  util.oneOfGetter = function getOneOf(fieldNames) {
      var fieldMap = {};
      for (var i = 0; i < fieldNames.length; ++i)
          fieldMap[fieldNames[i]] = 1;
  
      /**
       * @returns {string|undefined} Set field name, if any
       * @this Object
       * @ignore
       */
      return function() { // eslint-disable-line consistent-return
          for (var keys = Object.keys(this), i = keys.length - 1; i > -1; --i)
              if (fieldMap[keys[i]] === 1 && this[keys[i]] !== undefined && this[keys[i]] !== null)
                  return keys[i];
      };
  };
  
  /**
   * A OneOf setter as returned by {@link util.oneOfSetter}.
   * @typedef OneOfSetter
   * @type {function}
   * @param {string|undefined} value Field name
   * @returns {undefined}
   */
  
  /**
   * Builds a setter for a oneof's present field name.
   * @param {string[]} fieldNames Field names
   * @returns {OneOfSetter} Unbound setter
   */
  util.oneOfSetter = function setOneOf(fieldNames) {
  
      /**
       * @param {string} name Field name
       * @returns {undefined}
       * @this Object
       * @ignore
       */
      return function(name) {
          for (var i = 0; i < fieldNames.length; ++i)
              if (fieldNames[i] !== name)
                  delete this[fieldNames[i]];
      };
  };
  
  /**
   * Default conversion options used for {@link Message#toJSON} implementations.
   *
   * These options are close to proto3's JSON mapping with the exception that internal types like Any are handled just like messages. More precisely:
   *
   * - Longs become strings
   * - Enums become string keys
   * - Bytes become base64 encoded strings
   * - (Sub-)Messages become plain objects
   * - Maps become plain objects with all string keys
   * - Repeated fields become arrays
   * - NaN and Infinity for float and double fields become strings
   *
   * @type {IConversionOptions}
   * @see https://developers.google.com/protocol-buffers/docs/proto3?hl=en#json
   */
  util.toJSONOptions = {
      longs: String,
      enums: String,
      bytes: String,
      json: true
  };
  
  // Sets up buffer utility according to the environment (called in index-minimal)
  util._configure = function() {
      var Buffer = util.Buffer;
      /* istanbul ignore if */
      if (!Buffer) {
          util._Buffer_from = util._Buffer_allocUnsafe = null;
          return;
      }
      // because node 4.x buffers are incompatible & immutable
      // see: https://github.com/dcodeIO/protobuf.js/pull/665
      util._Buffer_from = Buffer.from !== Uint8Array.from && Buffer.from ||
          /* istanbul ignore next */
          function Buffer_from(value, encoding) {
              return new Buffer(value, encoding);
          };
      util._Buffer_allocUnsafe = Buffer.allocUnsafe ||
          /* istanbul ignore next */
          function Buffer_allocUnsafe(size) {
              return new Buffer(size);
          };
  };
  
  }).call(this)}).call(this,typeof global !== "undefined" ? global : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : {})
  },{"./longbits":15,"@protobufjs/aspromise":1,"@protobufjs/base64":2,"@protobufjs/eventemitter":3,"@protobufjs/float":4,"@protobufjs/inquire":5,"@protobufjs/pool":6,"@protobufjs/utf8":7}],17:[function(require,module,exports){
  "use strict";
  module.exports = Writer;
  
  var util      = require("./util/minimal");
  
  var BufferWriter; // cyclic
  
  var LongBits  = util.LongBits,
      base64    = util.base64,
      utf8      = util.utf8;
  
  /**
   * Constructs a new writer operation instance.
   * @classdesc Scheduled writer operation.
   * @constructor
   * @param {function(*, Uint8Array, number)} fn Function to call
   * @param {number} len Value byte length
   * @param {*} val Value to write
   * @ignore
   */
  function Op(fn, len, val) {
  
      /**
       * Function to call.
       * @type {function(Uint8Array, number, *)}
       */
      this.fn = fn;
  
      /**
       * Value byte length.
       * @type {number}
       */
      this.len = len;
  
      /**
       * Next operation.
       * @type {Writer.Op|undefined}
       */
      this.next = undefined;
  
      /**
       * Value to write.
       * @type {*}
       */
      this.val = val; // type varies
  }
  
  /* istanbul ignore next */
  function noop() {} // eslint-disable-line no-empty-function
  
  /**
   * Constructs a new writer state instance.
   * @classdesc Copied writer state.
   * @memberof Writer
   * @constructor
   * @param {Writer} writer Writer to copy state from
   * @ignore
   */
  function State(writer) {
  
      /**
       * Current head.
       * @type {Writer.Op}
       */
      this.head = writer.head;
  
      /**
       * Current tail.
       * @type {Writer.Op}
       */
      this.tail = writer.tail;
  
      /**
       * Current buffer length.
       * @type {number}
       */
      this.len = writer.len;
  
      /**
       * Next state.
       * @type {State|null}
       */
      this.next = writer.states;
  }
  
  /**
   * Constructs a new writer instance.
   * @classdesc Wire format writer using `Uint8Array` if available, otherwise `Array`.
   * @constructor
   */
  function Writer() {
  
      /**
       * Current length.
       * @type {number}
       */
      this.len = 0;
  
      /**
       * Operations head.
       * @type {Object}
       */
      this.head = new Op(noop, 0, 0);
  
      /**
       * Operations tail
       * @type {Object}
       */
      this.tail = this.head;
  
      /**
       * Linked forked states.
       * @type {Object|null}
       */
      this.states = null;
  
      // When a value is written, the writer calculates its byte length and puts it into a linked
      // list of operations to perform when finish() is called. This both allows us to allocate
      // buffers of the exact required size and reduces the amount of work we have to do compared
      // to first calculating over objects and then encoding over objects. In our case, the encoding
      // part is just a linked list walk calling operations with already prepared values.
  }
  
  var create = function create() {
      return util.Buffer
          ? function create_buffer_setup() {
              return (Writer.create = function create_buffer() {
                  return new BufferWriter();
              })();
          }
          /* istanbul ignore next */
          : function create_array() {
              return new Writer();
          };
  };
  
  /**
   * Creates a new writer.
   * @function
   * @returns {BufferWriter|Writer} A {@link BufferWriter} when Buffers are supported, otherwise a {@link Writer}
   */
  Writer.create = create();
  
  /**
   * Allocates a buffer of the specified size.
   * @param {number} size Buffer size
   * @returns {Uint8Array} Buffer
   */
  Writer.alloc = function alloc(size) {
      return new util.Array(size);
  };
  
  // Use Uint8Array buffer pool in the browser, just like node does with buffers
  /* istanbul ignore else */
  if (util.Array !== Array)
      Writer.alloc = util.pool(Writer.alloc, util.Array.prototype.subarray);
  
  /**
   * Pushes a new operation to the queue.
   * @param {function(Uint8Array, number, *)} fn Function to call
   * @param {number} len Value byte length
   * @param {number} val Value to write
   * @returns {Writer} `this`
   * @private
   */
  Writer.prototype._push = function push(fn, len, val) {
      this.tail = this.tail.next = new Op(fn, len, val);
      this.len += len;
      return this;
  };
  
  function writeByte(val, buf, pos) {
      buf[pos] = val & 255;
  }
  
  function writeVarint32(val, buf, pos) {
      while (val > 127) {
          buf[pos++] = val & 127 | 128;
          val >>>= 7;
      }
      buf[pos] = val;
  }
  
  /**
   * Constructs a new varint writer operation instance.
   * @classdesc Scheduled varint writer operation.
   * @extends Op
   * @constructor
   * @param {number} len Value byte length
   * @param {number} val Value to write
   * @ignore
   */
  function VarintOp(len, val) {
      this.len = len;
      this.next = undefined;
      this.val = val;
  }
  
  VarintOp.prototype = Object.create(Op.prototype);
  VarintOp.prototype.fn = writeVarint32;
  
  /**
   * Writes an unsigned 32 bit value as a varint.
   * @param {number} value Value to write
   * @returns {Writer} `this`
   */
  Writer.prototype.uint32 = function write_uint32(value) {
      // here, the call to this.push has been inlined and a varint specific Op subclass is used.
      // uint32 is by far the most frequently used operation and benefits significantly from this.
      this.len += (this.tail = this.tail.next = new VarintOp(
          (value = value >>> 0)
                  < 128       ? 1
          : value < 16384     ? 2
          : value < 2097152   ? 3
          : value < 268435456 ? 4
          :                     5,
      value)).len;
      return this;
  };
  
  /**
   * Writes a signed 32 bit value as a varint.
   * @function
   * @param {number} value Value to write
   * @returns {Writer} `this`
   */
  Writer.prototype.int32 = function write_int32(value) {
      return value < 0
          ? this._push(writeVarint64, 10, LongBits.fromNumber(value)) // 10 bytes per spec
          : this.uint32(value);
  };
  
  /**
   * Writes a 32 bit value as a varint, zig-zag encoded.
   * @param {number} value Value to write
   * @returns {Writer} `this`
   */
  Writer.prototype.sint32 = function write_sint32(value) {
      return this.uint32((value << 1 ^ value >> 31) >>> 0);
  };
  
  function writeVarint64(val, buf, pos) {
      while (val.hi) {
          buf[pos++] = val.lo & 127 | 128;
          val.lo = (val.lo >>> 7 | val.hi << 25) >>> 0;
          val.hi >>>= 7;
      }
      while (val.lo > 127) {
          buf[pos++] = val.lo & 127 | 128;
          val.lo = val.lo >>> 7;
      }
      buf[pos++] = val.lo;
  }
  
  /**
   * Writes an unsigned 64 bit value as a varint.
   * @param {Long|number|string} value Value to write
   * @returns {Writer} `this`
   * @throws {TypeError} If `value` is a string and no long library is present.
   */
  Writer.prototype.uint64 = function write_uint64(value) {
      var bits = LongBits.from(value);
      return this._push(writeVarint64, bits.length(), bits);
  };
  
  /**
   * Writes a signed 64 bit value as a varint.
   * @function
   * @param {Long|number|string} value Value to write
   * @returns {Writer} `this`
   * @throws {TypeError} If `value` is a string and no long library is present.
   */
  Writer.prototype.int64 = Writer.prototype.uint64;
  
  /**
   * Writes a signed 64 bit value as a varint, zig-zag encoded.
   * @param {Long|number|string} value Value to write
   * @returns {Writer} `this`
   * @throws {TypeError} If `value` is a string and no long library is present.
   */
  Writer.prototype.sint64 = function write_sint64(value) {
      var bits = LongBits.from(value).zzEncode();
      return this._push(writeVarint64, bits.length(), bits);
  };
  
  /**
   * Writes a boolish value as a varint.
   * @param {boolean} value Value to write
   * @returns {Writer} `this`
   */
  Writer.prototype.bool = function write_bool(value) {
      return this._push(writeByte, 1, value ? 1 : 0);
  };
  
  function writeFixed32(val, buf, pos) {
      buf[pos    ] =  val         & 255;
      buf[pos + 1] =  val >>> 8   & 255;
      buf[pos + 2] =  val >>> 16  & 255;
      buf[pos + 3] =  val >>> 24;
  }
  
  /**
   * Writes an unsigned 32 bit value as fixed 32 bits.
   * @param {number} value Value to write
   * @returns {Writer} `this`
   */
  Writer.prototype.fixed32 = function write_fixed32(value) {
      return this._push(writeFixed32, 4, value >>> 0);
  };
  
  /**
   * Writes a signed 32 bit value as fixed 32 bits.
   * @function
   * @param {number} value Value to write
   * @returns {Writer} `this`
   */
  Writer.prototype.sfixed32 = Writer.prototype.fixed32;
  
  /**
   * Writes an unsigned 64 bit value as fixed 64 bits.
   * @param {Long|number|string} value Value to write
   * @returns {Writer} `this`
   * @throws {TypeError} If `value` is a string and no long library is present.
   */
  Writer.prototype.fixed64 = function write_fixed64(value) {
      var bits = LongBits.from(value);
      return this._push(writeFixed32, 4, bits.lo)._push(writeFixed32, 4, bits.hi);
  };
  
  /**
   * Writes a signed 64 bit value as fixed 64 bits.
   * @function
   * @param {Long|number|string} value Value to write
   * @returns {Writer} `this`
   * @throws {TypeError} If `value` is a string and no long library is present.
   */
  Writer.prototype.sfixed64 = Writer.prototype.fixed64;
  
  /**
   * Writes a float (32 bit).
   * @function
   * @param {number} value Value to write
   * @returns {Writer} `this`
   */
  Writer.prototype.float = function write_float(value) {
      return this._push(util.float.writeFloatLE, 4, value);
  };
  
  /**
   * Writes a double (64 bit float).
   * @function
   * @param {number} value Value to write
   * @returns {Writer} `this`
   */
  Writer.prototype.double = function write_double(value) {
      return this._push(util.float.writeDoubleLE, 8, value);
  };
  
  var writeBytes = util.Array.prototype.set
      ? function writeBytes_set(val, buf, pos) {
          buf.set(val, pos); // also works for plain array values
      }
      /* istanbul ignore next */
      : function writeBytes_for(val, buf, pos) {
          for (var i = 0; i < val.length; ++i)
              buf[pos + i] = val[i];
      };
  
  /**
   * Writes a sequence of bytes.
   * @param {Uint8Array|string} value Buffer or base64 encoded string to write
   * @returns {Writer} `this`
   */
  Writer.prototype.bytes = function write_bytes(value) {
      var len = value.length >>> 0;
      if (!len)
          return this._push(writeByte, 1, 0);
      if (util.isString(value)) {
          var buf = Writer.alloc(len = base64.length(value));
          base64.decode(value, buf, 0);
          value = buf;
      }
      return this.uint32(len)._push(writeBytes, len, value);
  };
  
  /**
   * Writes a string.
   * @param {string} value Value to write
   * @returns {Writer} `this`
   */
  Writer.prototype.string = function write_string(value) {
      var len = utf8.length(value);
      return len
          ? this.uint32(len)._push(utf8.write, len, value)
          : this._push(writeByte, 1, 0);
  };
  
  /**
   * Forks this writer's state by pushing it to a stack.
   * Calling {@link Writer#reset|reset} or {@link Writer#ldelim|ldelim} resets the writer to the previous state.
   * @returns {Writer} `this`
   */
  Writer.prototype.fork = function fork() {
      this.states = new State(this);
      this.head = this.tail = new Op(noop, 0, 0);
      this.len = 0;
      return this;
  };
  
  /**
   * Resets this instance to the last state.
   * @returns {Writer} `this`
   */
  Writer.prototype.reset = function reset() {
      if (this.states) {
          this.head   = this.states.head;
          this.tail   = this.states.tail;
          this.len    = this.states.len;
          this.states = this.states.next;
      } else {
          this.head = this.tail = new Op(noop, 0, 0);
          this.len  = 0;
      }
      return this;
  };
  
  /**
   * Resets to the last state and appends the fork state's current write length as a varint followed by its operations.
   * @returns {Writer} `this`
   */
  Writer.prototype.ldelim = function ldelim() {
      var head = this.head,
          tail = this.tail,
          len  = this.len;
      this.reset().uint32(len);
      if (len) {
          this.tail.next = head.next; // skip noop
          this.tail = tail;
          this.len += len;
      }
      return this;
  };
  
  /**
   * Finishes the write operation.
   * @returns {Uint8Array} Finished buffer
   */
  Writer.prototype.finish = function finish() {
      var head = this.head.next, // skip noop
          buf  = this.constructor.alloc(this.len),
          pos  = 0;
      while (head) {
          head.fn(head.val, buf, pos);
          pos += head.len;
          head = head.next;
      }
      // this.head = this.tail = null;
      return buf;
  };
  
  Writer._configure = function(BufferWriter_) {
      BufferWriter = BufferWriter_;
      Writer.create = create();
      BufferWriter._configure();
  };
  
  },{"./util/minimal":16}],18:[function(require,module,exports){
  "use strict";
  module.exports = BufferWriter;
  
  // extends Writer
  var Writer = require("./writer");
  (BufferWriter.prototype = Object.create(Writer.prototype)).constructor = BufferWriter;
  
  var util = require("./util/minimal");
  
  /**
   * Constructs a new buffer writer instance.
   * @classdesc Wire format writer using node buffers.
   * @extends Writer
   * @constructor
   */
  function BufferWriter() {
      Writer.call(this);
  }
  
  BufferWriter._configure = function () {
      /**
       * Allocates a buffer of the specified size.
       * @function
       * @param {number} size Buffer size
       * @returns {Buffer} Buffer
       */
      BufferWriter.alloc = util._Buffer_allocUnsafe;
  
      BufferWriter.writeBytesBuffer = util.Buffer && util.Buffer.prototype instanceof Uint8Array && util.Buffer.prototype.set.name === "set"
          ? function writeBytesBuffer_set(val, buf, pos) {
            buf.set(val, pos); // faster than copy (requires node >= 4 where Buffers extend Uint8Array and set is properly inherited)
            // also works for plain array values
          }
          /* istanbul ignore next */
          : function writeBytesBuffer_copy(val, buf, pos) {
            if (val.copy) // Buffer values
              val.copy(buf, pos, 0, val.length);
            else for (var i = 0; i < val.length;) // plain array values
              buf[pos++] = val[i++];
          };
  };
  
  
  /**
   * @override
   */
  BufferWriter.prototype.bytes = function write_bytes_buffer(value) {
      if (util.isString(value))
          value = util._Buffer_from(value, "base64");
      var len = value.length >>> 0;
      this.uint32(len);
      if (len)
          this._push(BufferWriter.writeBytesBuffer, len, value);
      return this;
  };
  
  function writeStringBuffer(val, buf, pos) {
      if (val.length < 40) // plain js is faster for short strings (probably due to redundant assertions)
          util.utf8.write(val, buf, pos);
      else if (buf.utf8Write)
          buf.utf8Write(val, pos);
      else
          buf.write(val, pos);
  }
  
  /**
   * @override
   */
  BufferWriter.prototype.string = function write_string_buffer(value) {
      var len = util.Buffer.byteLength(value);
      this.uint32(len);
      if (len)
          this._push(writeStringBuffer, len, value);
      return this;
  };
  
  
  /**
   * Finishes the write operation.
   * @name BufferWriter#finish
   * @function
   * @returns {Buffer} Finished buffer
   */
  
  BufferWriter._configure();
  
  },{"./util/minimal":16,"./writer":17}],19:[function(require,module,exports){
  /*eslint-disable block-scoped-var, id-length, no-control-regex, no-magic-numbers, no-prototype-builtins, no-redeclare, no-shadow, no-var, sort-vars*/
  "use strict";
  
  var $protobuf = require("protobufjs/minimal");
  
  // Common aliases
  var $Reader = $protobuf.Reader, $Writer = $protobuf.Writer, $util = $protobuf.util;
  
  // Exported root namespace
  var $root = $protobuf.roots["default"] || ($protobuf.roots["default"] = {});
  
  $root.Announcement = (function() {
  
      /**
       * Properties of an Announcement.
       * @exports IAnnouncement
       * @interface IAnnouncement
       * @property {string} hardwareVersion Announcement hardwareVersion
       * @property {string} softwareVersion Announcement softwareVersion
       * @property {Announcement.ResetReason|null} [resetReason] Announcement resetReason
       * @property {number|null} [configurationVersion] Announcement configurationVersion
       */
  
      /**
       * Constructs a new Announcement.
       * @exports Announcement
       * @classdesc Represents an Announcement.
       * @implements IAnnouncement
       * @constructor
       * @param {IAnnouncement=} [properties] Properties to set
       */
      function Announcement(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * Announcement hardwareVersion.
       * @member {string} hardwareVersion
       * @memberof Announcement
       * @instance
       */
      Announcement.prototype.hardwareVersion = "";
  
      /**
       * Announcement softwareVersion.
       * @member {string} softwareVersion
       * @memberof Announcement
       * @instance
       */
      Announcement.prototype.softwareVersion = "";
  
      /**
       * Announcement resetReason.
       * @member {Announcement.ResetReason} resetReason
       * @memberof Announcement
       * @instance
       */
      Announcement.prototype.resetReason = 0;
  
      /**
       * Announcement configurationVersion.
       * @member {number} configurationVersion
       * @memberof Announcement
       * @instance
       */
      Announcement.prototype.configurationVersion = 0;
  
      /**
       * Creates a new Announcement instance using the specified properties.
       * @function create
       * @memberof Announcement
       * @static
       * @param {IAnnouncement=} [properties] Properties to set
       * @returns {Announcement} Announcement instance
       */
      Announcement.create = function create(properties) {
          return new Announcement(properties);
      };
  
      /**
       * Encodes the specified Announcement message. Does not implicitly {@link Announcement.verify|verify} messages.
       * @function encode
       * @memberof Announcement
       * @static
       * @param {IAnnouncement} message Announcement message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      Announcement.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 2 =*/10).string(message.hardwareVersion);
          writer.uint32(/* id 2, wireType 2 =*/18).string(message.softwareVersion);
          if (message.resetReason != null && Object.hasOwnProperty.call(message, "resetReason"))
              writer.uint32(/* id 3, wireType 0 =*/24).int32(message.resetReason);
          if (message.configurationVersion != null && Object.hasOwnProperty.call(message, "configurationVersion"))
              writer.uint32(/* id 4, wireType 0 =*/32).uint32(message.configurationVersion);
          return writer;
      };
  
      /**
       * Encodes the specified Announcement message, length delimited. Does not implicitly {@link Announcement.verify|verify} messages.
       * @function encodeDelimited
       * @memberof Announcement
       * @static
       * @param {IAnnouncement} message Announcement message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      Announcement.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes an Announcement message from the specified reader or buffer.
       * @function decode
       * @memberof Announcement
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {Announcement} Announcement
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      Announcement.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.Announcement();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.hardwareVersion = reader.string();
                      break;
                  }
              case 2: {
                      message.softwareVersion = reader.string();
                      break;
                  }
              case 3: {
                      message.resetReason = reader.int32();
                      break;
                  }
              case 4: {
                      message.configurationVersion = reader.uint32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("hardwareVersion"))
              throw $util.ProtocolError("missing required 'hardwareVersion'", { instance: message });
          if (!message.hasOwnProperty("softwareVersion"))
              throw $util.ProtocolError("missing required 'softwareVersion'", { instance: message });
          return message;
      };
  
      /**
       * Decodes an Announcement message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof Announcement
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {Announcement} Announcement
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      Announcement.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies an Announcement message.
       * @function verify
       * @memberof Announcement
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      Announcement.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isString(message.hardwareVersion))
              return "hardwareVersion: string expected";
          if (!$util.isString(message.softwareVersion))
              return "softwareVersion: string expected";
          if (message.resetReason != null && message.hasOwnProperty("resetReason"))
              switch (message.resetReason) {
              default:
                  return "resetReason: enum value expected";
              case 0:
              case 1:
              case 2:
              case 3:
              case 4:
              case 5:
              case 6:
                  break;
              }
          if (message.configurationVersion != null && message.hasOwnProperty("configurationVersion"))
              if (!$util.isInteger(message.configurationVersion))
                  return "configurationVersion: integer expected";
          return null;
      };
  
      /**
       * Creates an Announcement message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof Announcement
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {Announcement} Announcement
       */
      Announcement.fromObject = function fromObject(object) {
          if (object instanceof $root.Announcement)
              return object;
          var message = new $root.Announcement();
          if (object.hardwareVersion != null)
              message.hardwareVersion = String(object.hardwareVersion);
          if (object.softwareVersion != null)
              message.softwareVersion = String(object.softwareVersion);
          switch (object.resetReason) {
          default:
              if (typeof object.resetReason === "number") {
                  message.resetReason = object.resetReason;
                  break;
              }
              break;
          case "SOFTWARE":
          case 0:
              message.resetReason = 0;
              break;
          case "WATCHDOG":
          case 1:
              message.resetReason = 1;
              break;
          case "EXTERNAL":
          case 2:
              message.resetReason = 2;
              break;
          case "BURN_OUT_DETECTOR_3V3":
          case 3:
              message.resetReason = 3;
              break;
          case "BURN_OUT_DETECTOR_1V2":
          case 4:
              message.resetReason = 4;
              break;
          case "POWER_ON_RESET":
          case 5:
              message.resetReason = 5;
              break;
          case "UNKNOWN":
          case 6:
              message.resetReason = 6;
              break;
          }
          if (object.configurationVersion != null)
              message.configurationVersion = object.configurationVersion >>> 0;
          return message;
      };
  
      /**
       * Creates a plain object from an Announcement message. Also converts values to other types if specified.
       * @function toObject
       * @memberof Announcement
       * @static
       * @param {Announcement} message Announcement
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      Announcement.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults) {
              object.hardwareVersion = "";
              object.softwareVersion = "";
              object.resetReason = options.enums === String ? "SOFTWARE" : 0;
              object.configurationVersion = 0;
          }
          if (message.hardwareVersion != null && message.hasOwnProperty("hardwareVersion"))
              object.hardwareVersion = message.hardwareVersion;
          if (message.softwareVersion != null && message.hasOwnProperty("softwareVersion"))
              object.softwareVersion = message.softwareVersion;
          if (message.resetReason != null && message.hasOwnProperty("resetReason"))
              object.resetReason = options.enums === String ? $root.Announcement.ResetReason[message.resetReason] === undefined ? message.resetReason : $root.Announcement.ResetReason[message.resetReason] : message.resetReason;
          if (message.configurationVersion != null && message.hasOwnProperty("configurationVersion"))
              object.configurationVersion = message.configurationVersion;
          return object;
      };
  
      /**
       * Converts this Announcement to JSON.
       * @function toJSON
       * @memberof Announcement
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      Announcement.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for Announcement
       * @function getTypeUrl
       * @memberof Announcement
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      Announcement.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/Announcement";
      };
  
      /**
       * ResetReason enum.
       * @name Announcement.ResetReason
       * @enum {number}
       * @property {number} SOFTWARE=0 SOFTWARE value
       * @property {number} WATCHDOG=1 WATCHDOG value
       * @property {number} EXTERNAL=2 EXTERNAL value
       * @property {number} BURN_OUT_DETECTOR_3V3=3 BURN_OUT_DETECTOR_3V3 value
       * @property {number} BURN_OUT_DETECTOR_1V2=4 BURN_OUT_DETECTOR_1V2 value
       * @property {number} POWER_ON_RESET=5 POWER_ON_RESET value
       * @property {number} UNKNOWN=6 UNKNOWN value
       */
      Announcement.ResetReason = (function() {
          var valuesById = {}, values = Object.create(valuesById);
          values[valuesById[0] = "SOFTWARE"] = 0;
          values[valuesById[1] = "WATCHDOG"] = 1;
          values[valuesById[2] = "EXTERNAL"] = 2;
          values[valuesById[3] = "BURN_OUT_DETECTOR_3V3"] = 3;
          values[valuesById[4] = "BURN_OUT_DETECTOR_1V2"] = 4;
          values[valuesById[5] = "POWER_ON_RESET"] = 5;
          values[valuesById[6] = "UNKNOWN"] = 6;
          return values;
      })();
  
      return Announcement;
  })();
  
  $root.Heartbeat = (function() {
  
      /**
       * Properties of a Heartbeat.
       * @exports IHeartbeat
       * @interface IHeartbeat
       * @property {number} batteryVoltage Heartbeat batteryVoltage
       * @property {number} txPower Heartbeat txPower
       * @property {number} downlinkRssi Heartbeat downlinkRssi
       * @property {number} temperature Heartbeat temperature
       */
  
      /**
       * Constructs a new Heartbeat.
       * @exports Heartbeat
       * @classdesc Represents a Heartbeat.
       * @implements IHeartbeat
       * @constructor
       * @param {IHeartbeat=} [properties] Properties to set
       */
      function Heartbeat(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * Heartbeat batteryVoltage.
       * @member {number} batteryVoltage
       * @memberof Heartbeat
       * @instance
       */
      Heartbeat.prototype.batteryVoltage = 0;
  
      /**
       * Heartbeat txPower.
       * @member {number} txPower
       * @memberof Heartbeat
       * @instance
       */
      Heartbeat.prototype.txPower = 0;
  
      /**
       * Heartbeat downlinkRssi.
       * @member {number} downlinkRssi
       * @memberof Heartbeat
       * @instance
       */
      Heartbeat.prototype.downlinkRssi = 0;
  
      /**
       * Heartbeat temperature.
       * @member {number} temperature
       * @memberof Heartbeat
       * @instance
       */
      Heartbeat.prototype.temperature = 0;
  
      /**
       * Creates a new Heartbeat instance using the specified properties.
       * @function create
       * @memberof Heartbeat
       * @static
       * @param {IHeartbeat=} [properties] Properties to set
       * @returns {Heartbeat} Heartbeat instance
       */
      Heartbeat.create = function create(properties) {
          return new Heartbeat(properties);
      };
  
      /**
       * Encodes the specified Heartbeat message. Does not implicitly {@link Heartbeat.verify|verify} messages.
       * @function encode
       * @memberof Heartbeat
       * @static
       * @param {IHeartbeat} message Heartbeat message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      Heartbeat.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.batteryVoltage);
          writer.uint32(/* id 2, wireType 0 =*/16).uint32(message.txPower);
          writer.uint32(/* id 3, wireType 0 =*/24).uint32(message.downlinkRssi);
          writer.uint32(/* id 4, wireType 0 =*/32).int32(message.temperature);
          return writer;
      };
  
      /**
       * Encodes the specified Heartbeat message, length delimited. Does not implicitly {@link Heartbeat.verify|verify} messages.
       * @function encodeDelimited
       * @memberof Heartbeat
       * @static
       * @param {IHeartbeat} message Heartbeat message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      Heartbeat.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a Heartbeat message from the specified reader or buffer.
       * @function decode
       * @memberof Heartbeat
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {Heartbeat} Heartbeat
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      Heartbeat.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.Heartbeat();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.batteryVoltage = reader.uint32();
                      break;
                  }
              case 2: {
                      message.txPower = reader.uint32();
                      break;
                  }
              case 3: {
                      message.downlinkRssi = reader.uint32();
                      break;
                  }
              case 4: {
                      message.temperature = reader.int32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("batteryVoltage"))
              throw $util.ProtocolError("missing required 'batteryVoltage'", { instance: message });
          if (!message.hasOwnProperty("txPower"))
              throw $util.ProtocolError("missing required 'txPower'", { instance: message });
          if (!message.hasOwnProperty("downlinkRssi"))
              throw $util.ProtocolError("missing required 'downlinkRssi'", { instance: message });
          if (!message.hasOwnProperty("temperature"))
              throw $util.ProtocolError("missing required 'temperature'", { instance: message });
          return message;
      };
  
      /**
       * Decodes a Heartbeat message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof Heartbeat
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {Heartbeat} Heartbeat
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      Heartbeat.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a Heartbeat message.
       * @function verify
       * @memberof Heartbeat
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      Heartbeat.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isInteger(message.batteryVoltage))
              return "batteryVoltage: integer expected";
          if (!$util.isInteger(message.txPower))
              return "txPower: integer expected";
          if (!$util.isInteger(message.downlinkRssi))
              return "downlinkRssi: integer expected";
          if (!$util.isInteger(message.temperature))
              return "temperature: integer expected";
          return null;
      };
  
      /**
       * Creates a Heartbeat message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof Heartbeat
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {Heartbeat} Heartbeat
       */
      Heartbeat.fromObject = function fromObject(object) {
          if (object instanceof $root.Heartbeat)
              return object;
          var message = new $root.Heartbeat();
          if (object.batteryVoltage != null)
              message.batteryVoltage = object.batteryVoltage >>> 0;
          if (object.txPower != null)
              message.txPower = object.txPower >>> 0;
          if (object.downlinkRssi != null)
              message.downlinkRssi = object.downlinkRssi >>> 0;
          if (object.temperature != null)
              message.temperature = object.temperature | 0;
          return message;
      };
  
      /**
       * Creates a plain object from a Heartbeat message. Also converts values to other types if specified.
       * @function toObject
       * @memberof Heartbeat
       * @static
       * @param {Heartbeat} message Heartbeat
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      Heartbeat.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults) {
              object.batteryVoltage = 0;
              object.txPower = 0;
              object.downlinkRssi = 0;
              object.temperature = 0;
          }
          if (message.batteryVoltage != null && message.hasOwnProperty("batteryVoltage"))
              object.batteryVoltage = message.batteryVoltage;
          if (message.txPower != null && message.hasOwnProperty("txPower"))
              object.txPower = message.txPower;
          if (message.downlinkRssi != null && message.hasOwnProperty("downlinkRssi"))
              object.downlinkRssi = message.downlinkRssi;
          if (message.temperature != null && message.hasOwnProperty("temperature"))
              object.temperature = message.temperature;
          return object;
      };
  
      /**
       * Converts this Heartbeat to JSON.
       * @function toJSON
       * @memberof Heartbeat
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      Heartbeat.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for Heartbeat
       * @function getTypeUrl
       * @memberof Heartbeat
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      Heartbeat.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/Heartbeat";
      };
  
      return Heartbeat;
  })();
  
  $root.SoftwareAssertion = (function() {
  
      /**
       * Properties of a SoftwareAssertion.
       * @exports ISoftwareAssertion
       * @interface ISoftwareAssertion
       * @property {string} file SoftwareAssertion file
       * @property {number} line SoftwareAssertion line
       */
  
      /**
       * Constructs a new SoftwareAssertion.
       * @exports SoftwareAssertion
       * @classdesc Represents a SoftwareAssertion.
       * @implements ISoftwareAssertion
       * @constructor
       * @param {ISoftwareAssertion=} [properties] Properties to set
       */
      function SoftwareAssertion(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * SoftwareAssertion file.
       * @member {string} file
       * @memberof SoftwareAssertion
       * @instance
       */
      SoftwareAssertion.prototype.file = "";
  
      /**
       * SoftwareAssertion line.
       * @member {number} line
       * @memberof SoftwareAssertion
       * @instance
       */
      SoftwareAssertion.prototype.line = 0;
  
      /**
       * Creates a new SoftwareAssertion instance using the specified properties.
       * @function create
       * @memberof SoftwareAssertion
       * @static
       * @param {ISoftwareAssertion=} [properties] Properties to set
       * @returns {SoftwareAssertion} SoftwareAssertion instance
       */
      SoftwareAssertion.create = function create(properties) {
          return new SoftwareAssertion(properties);
      };
  
      /**
       * Encodes the specified SoftwareAssertion message. Does not implicitly {@link SoftwareAssertion.verify|verify} messages.
       * @function encode
       * @memberof SoftwareAssertion
       * @static
       * @param {ISoftwareAssertion} message SoftwareAssertion message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      SoftwareAssertion.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 2 =*/10).string(message.file);
          writer.uint32(/* id 2, wireType 0 =*/16).uint32(message.line);
          return writer;
      };
  
      /**
       * Encodes the specified SoftwareAssertion message, length delimited. Does not implicitly {@link SoftwareAssertion.verify|verify} messages.
       * @function encodeDelimited
       * @memberof SoftwareAssertion
       * @static
       * @param {ISoftwareAssertion} message SoftwareAssertion message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      SoftwareAssertion.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a SoftwareAssertion message from the specified reader or buffer.
       * @function decode
       * @memberof SoftwareAssertion
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {SoftwareAssertion} SoftwareAssertion
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      SoftwareAssertion.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.SoftwareAssertion();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.file = reader.string();
                      break;
                  }
              case 2: {
                      message.line = reader.uint32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("file"))
              throw $util.ProtocolError("missing required 'file'", { instance: message });
          if (!message.hasOwnProperty("line"))
              throw $util.ProtocolError("missing required 'line'", { instance: message });
          return message;
      };
  
      /**
       * Decodes a SoftwareAssertion message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof SoftwareAssertion
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {SoftwareAssertion} SoftwareAssertion
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      SoftwareAssertion.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a SoftwareAssertion message.
       * @function verify
       * @memberof SoftwareAssertion
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      SoftwareAssertion.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isString(message.file))
              return "file: string expected";
          if (!$util.isInteger(message.line))
              return "line: integer expected";
          return null;
      };
  
      /**
       * Creates a SoftwareAssertion message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof SoftwareAssertion
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {SoftwareAssertion} SoftwareAssertion
       */
      SoftwareAssertion.fromObject = function fromObject(object) {
          if (object instanceof $root.SoftwareAssertion)
              return object;
          var message = new $root.SoftwareAssertion();
          if (object.file != null)
              message.file = String(object.file);
          if (object.line != null)
              message.line = object.line >>> 0;
          return message;
      };
  
      /**
       * Creates a plain object from a SoftwareAssertion message. Also converts values to other types if specified.
       * @function toObject
       * @memberof SoftwareAssertion
       * @static
       * @param {SoftwareAssertion} message SoftwareAssertion
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      SoftwareAssertion.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults) {
              object.file = "";
              object.line = 0;
          }
          if (message.file != null && message.hasOwnProperty("file"))
              object.file = message.file;
          if (message.line != null && message.hasOwnProperty("line"))
              object.line = message.line;
          return object;
      };
  
      /**
       * Converts this SoftwareAssertion to JSON.
       * @function toJSON
       * @memberof SoftwareAssertion
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      SoftwareAssertion.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for SoftwareAssertion
       * @function getTypeUrl
       * @memberof SoftwareAssertion
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      SoftwareAssertion.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/SoftwareAssertion";
      };
  
      return SoftwareAssertion;
  })();
  
  $root.SmokeSensorEvent = (function() {
  
      /**
       * Properties of a SmokeSensorEvent.
       * @exports ISmokeSensorEvent
       * @interface ISmokeSensorEvent
       * @property {number} frameId SmokeSensorEvent frameId
       * @property {number} timestamp SmokeSensorEvent timestamp
       * @property {number} counter SmokeSensorEvent counter
       * @property {number} temperature SmokeSensorEvent temperature
       */
  
      /**
       * Constructs a new SmokeSensorEvent.
       * @exports SmokeSensorEvent
       * @classdesc Represents a SmokeSensorEvent.
       * @implements ISmokeSensorEvent
       * @constructor
       * @param {ISmokeSensorEvent=} [properties] Properties to set
       */
      function SmokeSensorEvent(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * SmokeSensorEvent frameId.
       * @member {number} frameId
       * @memberof SmokeSensorEvent
       * @instance
       */
      SmokeSensorEvent.prototype.frameId = 0;
  
      /**
       * SmokeSensorEvent timestamp.
       * @member {number} timestamp
       * @memberof SmokeSensorEvent
       * @instance
       */
      SmokeSensorEvent.prototype.timestamp = 0;
  
      /**
       * SmokeSensorEvent counter.
       * @member {number} counter
       * @memberof SmokeSensorEvent
       * @instance
       */
      SmokeSensorEvent.prototype.counter = 0;
  
      /**
       * SmokeSensorEvent temperature.
       * @member {number} temperature
       * @memberof SmokeSensorEvent
       * @instance
       */
      SmokeSensorEvent.prototype.temperature = 0;
  
      /**
       * Creates a new SmokeSensorEvent instance using the specified properties.
       * @function create
       * @memberof SmokeSensorEvent
       * @static
       * @param {ISmokeSensorEvent=} [properties] Properties to set
       * @returns {SmokeSensorEvent} SmokeSensorEvent instance
       */
      SmokeSensorEvent.create = function create(properties) {
          return new SmokeSensorEvent(properties);
      };
  
      /**
       * Encodes the specified SmokeSensorEvent message. Does not implicitly {@link SmokeSensorEvent.verify|verify} messages.
       * @function encode
       * @memberof SmokeSensorEvent
       * @static
       * @param {ISmokeSensorEvent} message SmokeSensorEvent message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      SmokeSensorEvent.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.frameId);
          writer.uint32(/* id 2, wireType 0 =*/16).uint32(message.timestamp);
          writer.uint32(/* id 3, wireType 0 =*/24).uint32(message.counter);
          writer.uint32(/* id 4, wireType 0 =*/32).int32(message.temperature);
          return writer;
      };
  
      /**
       * Encodes the specified SmokeSensorEvent message, length delimited. Does not implicitly {@link SmokeSensorEvent.verify|verify} messages.
       * @function encodeDelimited
       * @memberof SmokeSensorEvent
       * @static
       * @param {ISmokeSensorEvent} message SmokeSensorEvent message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      SmokeSensorEvent.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a SmokeSensorEvent message from the specified reader or buffer.
       * @function decode
       * @memberof SmokeSensorEvent
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {SmokeSensorEvent} SmokeSensorEvent
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      SmokeSensorEvent.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.SmokeSensorEvent();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.frameId = reader.uint32();
                      break;
                  }
              case 2: {
                      message.timestamp = reader.uint32();
                      break;
                  }
              case 3: {
                      message.counter = reader.uint32();
                      break;
                  }
              case 4: {
                      message.temperature = reader.int32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("frameId"))
              throw $util.ProtocolError("missing required 'frameId'", { instance: message });
          if (!message.hasOwnProperty("timestamp"))
              throw $util.ProtocolError("missing required 'timestamp'", { instance: message });
          if (!message.hasOwnProperty("counter"))
              throw $util.ProtocolError("missing required 'counter'", { instance: message });
          if (!message.hasOwnProperty("temperature"))
              throw $util.ProtocolError("missing required 'temperature'", { instance: message });
          return message;
      };
  
      /**
       * Decodes a SmokeSensorEvent message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof SmokeSensorEvent
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {SmokeSensorEvent} SmokeSensorEvent
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      SmokeSensorEvent.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a SmokeSensorEvent message.
       * @function verify
       * @memberof SmokeSensorEvent
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      SmokeSensorEvent.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isInteger(message.frameId))
              return "frameId: integer expected";
          if (!$util.isInteger(message.timestamp))
              return "timestamp: integer expected";
          if (!$util.isInteger(message.counter))
              return "counter: integer expected";
          if (!$util.isInteger(message.temperature))
              return "temperature: integer expected";
          return null;
      };
  
      /**
       * Creates a SmokeSensorEvent message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof SmokeSensorEvent
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {SmokeSensorEvent} SmokeSensorEvent
       */
      SmokeSensorEvent.fromObject = function fromObject(object) {
          if (object instanceof $root.SmokeSensorEvent)
              return object;
          var message = new $root.SmokeSensorEvent();
          if (object.frameId != null)
              message.frameId = object.frameId >>> 0;
          if (object.timestamp != null)
              message.timestamp = object.timestamp >>> 0;
          if (object.counter != null)
              message.counter = object.counter >>> 0;
          if (object.temperature != null)
              message.temperature = object.temperature | 0;
          return message;
      };
  
      /**
       * Creates a plain object from a SmokeSensorEvent message. Also converts values to other types if specified.
       * @function toObject
       * @memberof SmokeSensorEvent
       * @static
       * @param {SmokeSensorEvent} message SmokeSensorEvent
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      SmokeSensorEvent.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults) {
              object.frameId = 0;
              object.timestamp = 0;
              object.counter = 0;
              object.temperature = 0;
          }
          if (message.frameId != null && message.hasOwnProperty("frameId"))
              object.frameId = message.frameId;
          if (message.timestamp != null && message.hasOwnProperty("timestamp"))
              object.timestamp = message.timestamp;
          if (message.counter != null && message.hasOwnProperty("counter"))
              object.counter = message.counter;
          if (message.temperature != null && message.hasOwnProperty("temperature"))
              object.temperature = message.temperature;
          return object;
      };
  
      /**
       * Converts this SmokeSensorEvent to JSON.
       * @function toJSON
       * @memberof SmokeSensorEvent
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      SmokeSensorEvent.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for SmokeSensorEvent
       * @function getTypeUrl
       * @memberof SmokeSensorEvent
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      SmokeSensorEvent.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/SmokeSensorEvent";
      };
  
      return SmokeSensorEvent;
  })();
  
  $root.UnknownSmokeSensorEvent = (function() {
  
      /**
       * Properties of an UnknownSmokeSensorEvent.
       * @exports IUnknownSmokeSensorEvent
       * @interface IUnknownSmokeSensorEvent
       * @property {number} timestamp UnknownSmokeSensorEvent timestamp
       * @property {number} counter UnknownSmokeSensorEvent counter
       * @property {number} temperature UnknownSmokeSensorEvent temperature
       */
  
      /**
       * Constructs a new UnknownSmokeSensorEvent.
       * @exports UnknownSmokeSensorEvent
       * @classdesc Represents an UnknownSmokeSensorEvent.
       * @implements IUnknownSmokeSensorEvent
       * @constructor
       * @param {IUnknownSmokeSensorEvent=} [properties] Properties to set
       */
      function UnknownSmokeSensorEvent(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * UnknownSmokeSensorEvent timestamp.
       * @member {number} timestamp
       * @memberof UnknownSmokeSensorEvent
       * @instance
       */
      UnknownSmokeSensorEvent.prototype.timestamp = 0;
  
      /**
       * UnknownSmokeSensorEvent counter.
       * @member {number} counter
       * @memberof UnknownSmokeSensorEvent
       * @instance
       */
      UnknownSmokeSensorEvent.prototype.counter = 0;
  
      /**
       * UnknownSmokeSensorEvent temperature.
       * @member {number} temperature
       * @memberof UnknownSmokeSensorEvent
       * @instance
       */
      UnknownSmokeSensorEvent.prototype.temperature = 0;
  
      /**
       * Creates a new UnknownSmokeSensorEvent instance using the specified properties.
       * @function create
       * @memberof UnknownSmokeSensorEvent
       * @static
       * @param {IUnknownSmokeSensorEvent=} [properties] Properties to set
       * @returns {UnknownSmokeSensorEvent} UnknownSmokeSensorEvent instance
       */
      UnknownSmokeSensorEvent.create = function create(properties) {
          return new UnknownSmokeSensorEvent(properties);
      };
  
      /**
       * Encodes the specified UnknownSmokeSensorEvent message. Does not implicitly {@link UnknownSmokeSensorEvent.verify|verify} messages.
       * @function encode
       * @memberof UnknownSmokeSensorEvent
       * @static
       * @param {IUnknownSmokeSensorEvent} message UnknownSmokeSensorEvent message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      UnknownSmokeSensorEvent.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.timestamp);
          writer.uint32(/* id 2, wireType 0 =*/16).uint32(message.counter);
          writer.uint32(/* id 3, wireType 0 =*/24).int32(message.temperature);
          return writer;
      };
  
      /**
       * Encodes the specified UnknownSmokeSensorEvent message, length delimited. Does not implicitly {@link UnknownSmokeSensorEvent.verify|verify} messages.
       * @function encodeDelimited
       * @memberof UnknownSmokeSensorEvent
       * @static
       * @param {IUnknownSmokeSensorEvent} message UnknownSmokeSensorEvent message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      UnknownSmokeSensorEvent.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes an UnknownSmokeSensorEvent message from the specified reader or buffer.
       * @function decode
       * @memberof UnknownSmokeSensorEvent
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {UnknownSmokeSensorEvent} UnknownSmokeSensorEvent
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      UnknownSmokeSensorEvent.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.UnknownSmokeSensorEvent();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.timestamp = reader.uint32();
                      break;
                  }
              case 2: {
                      message.counter = reader.uint32();
                      break;
                  }
              case 3: {
                      message.temperature = reader.int32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("timestamp"))
              throw $util.ProtocolError("missing required 'timestamp'", { instance: message });
          if (!message.hasOwnProperty("counter"))
              throw $util.ProtocolError("missing required 'counter'", { instance: message });
          if (!message.hasOwnProperty("temperature"))
              throw $util.ProtocolError("missing required 'temperature'", { instance: message });
          return message;
      };
  
      /**
       * Decodes an UnknownSmokeSensorEvent message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof UnknownSmokeSensorEvent
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {UnknownSmokeSensorEvent} UnknownSmokeSensorEvent
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      UnknownSmokeSensorEvent.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies an UnknownSmokeSensorEvent message.
       * @function verify
       * @memberof UnknownSmokeSensorEvent
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      UnknownSmokeSensorEvent.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isInteger(message.timestamp))
              return "timestamp: integer expected";
          if (!$util.isInteger(message.counter))
              return "counter: integer expected";
          if (!$util.isInteger(message.temperature))
              return "temperature: integer expected";
          return null;
      };
  
      /**
       * Creates an UnknownSmokeSensorEvent message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof UnknownSmokeSensorEvent
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {UnknownSmokeSensorEvent} UnknownSmokeSensorEvent
       */
      UnknownSmokeSensorEvent.fromObject = function fromObject(object) {
          if (object instanceof $root.UnknownSmokeSensorEvent)
              return object;
          var message = new $root.UnknownSmokeSensorEvent();
          if (object.timestamp != null)
              message.timestamp = object.timestamp >>> 0;
          if (object.counter != null)
              message.counter = object.counter >>> 0;
          if (object.temperature != null)
              message.temperature = object.temperature | 0;
          return message;
      };
  
      /**
       * Creates a plain object from an UnknownSmokeSensorEvent message. Also converts values to other types if specified.
       * @function toObject
       * @memberof UnknownSmokeSensorEvent
       * @static
       * @param {UnknownSmokeSensorEvent} message UnknownSmokeSensorEvent
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      UnknownSmokeSensorEvent.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults) {
              object.timestamp = 0;
              object.counter = 0;
              object.temperature = 0;
          }
          if (message.timestamp != null && message.hasOwnProperty("timestamp"))
              object.timestamp = message.timestamp;
          if (message.counter != null && message.hasOwnProperty("counter"))
              object.counter = message.counter;
          if (message.temperature != null && message.hasOwnProperty("temperature"))
              object.temperature = message.temperature;
          return object;
      };
  
      /**
       * Converts this UnknownSmokeSensorEvent to JSON.
       * @function toJSON
       * @memberof UnknownSmokeSensorEvent
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      UnknownSmokeSensorEvent.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for UnknownSmokeSensorEvent
       * @function getTypeUrl
       * @memberof UnknownSmokeSensorEvent
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      UnknownSmokeSensorEvent.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/UnknownSmokeSensorEvent";
      };
  
      return UnknownSmokeSensorEvent;
  })();
  
  $root.EndOfAlarmEvent = (function() {
  
      /**
       * Properties of an EndOfAlarmEvent.
       * @exports IEndOfAlarmEvent
       * @interface IEndOfAlarmEvent
       * @property {number} counter EndOfAlarmEvent counter
       * @property {number} timestamp EndOfAlarmEvent timestamp
       */
  
      /**
       * Constructs a new EndOfAlarmEvent.
       * @exports EndOfAlarmEvent
       * @classdesc Represents an EndOfAlarmEvent.
       * @implements IEndOfAlarmEvent
       * @constructor
       * @param {IEndOfAlarmEvent=} [properties] Properties to set
       */
      function EndOfAlarmEvent(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * EndOfAlarmEvent counter.
       * @member {number} counter
       * @memberof EndOfAlarmEvent
       * @instance
       */
      EndOfAlarmEvent.prototype.counter = 0;
  
      /**
       * EndOfAlarmEvent timestamp.
       * @member {number} timestamp
       * @memberof EndOfAlarmEvent
       * @instance
       */
      EndOfAlarmEvent.prototype.timestamp = 0;
  
      /**
       * Creates a new EndOfAlarmEvent instance using the specified properties.
       * @function create
       * @memberof EndOfAlarmEvent
       * @static
       * @param {IEndOfAlarmEvent=} [properties] Properties to set
       * @returns {EndOfAlarmEvent} EndOfAlarmEvent instance
       */
      EndOfAlarmEvent.create = function create(properties) {
          return new EndOfAlarmEvent(properties);
      };
  
      /**
       * Encodes the specified EndOfAlarmEvent message. Does not implicitly {@link EndOfAlarmEvent.verify|verify} messages.
       * @function encode
       * @memberof EndOfAlarmEvent
       * @static
       * @param {IEndOfAlarmEvent} message EndOfAlarmEvent message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      EndOfAlarmEvent.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.counter);
          writer.uint32(/* id 2, wireType 0 =*/16).uint32(message.timestamp);
          return writer;
      };
  
      /**
       * Encodes the specified EndOfAlarmEvent message, length delimited. Does not implicitly {@link EndOfAlarmEvent.verify|verify} messages.
       * @function encodeDelimited
       * @memberof EndOfAlarmEvent
       * @static
       * @param {IEndOfAlarmEvent} message EndOfAlarmEvent message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      EndOfAlarmEvent.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes an EndOfAlarmEvent message from the specified reader or buffer.
       * @function decode
       * @memberof EndOfAlarmEvent
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {EndOfAlarmEvent} EndOfAlarmEvent
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      EndOfAlarmEvent.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.EndOfAlarmEvent();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.counter = reader.uint32();
                      break;
                  }
              case 2: {
                      message.timestamp = reader.uint32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("counter"))
              throw $util.ProtocolError("missing required 'counter'", { instance: message });
          if (!message.hasOwnProperty("timestamp"))
              throw $util.ProtocolError("missing required 'timestamp'", { instance: message });
          return message;
      };
  
      /**
       * Decodes an EndOfAlarmEvent message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof EndOfAlarmEvent
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {EndOfAlarmEvent} EndOfAlarmEvent
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      EndOfAlarmEvent.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies an EndOfAlarmEvent message.
       * @function verify
       * @memberof EndOfAlarmEvent
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      EndOfAlarmEvent.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isInteger(message.counter))
              return "counter: integer expected";
          if (!$util.isInteger(message.timestamp))
              return "timestamp: integer expected";
          return null;
      };
  
      /**
       * Creates an EndOfAlarmEvent message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof EndOfAlarmEvent
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {EndOfAlarmEvent} EndOfAlarmEvent
       */
      EndOfAlarmEvent.fromObject = function fromObject(object) {
          if (object instanceof $root.EndOfAlarmEvent)
              return object;
          var message = new $root.EndOfAlarmEvent();
          if (object.counter != null)
              message.counter = object.counter >>> 0;
          if (object.timestamp != null)
              message.timestamp = object.timestamp >>> 0;
          return message;
      };
  
      /**
       * Creates a plain object from an EndOfAlarmEvent message. Also converts values to other types if specified.
       * @function toObject
       * @memberof EndOfAlarmEvent
       * @static
       * @param {EndOfAlarmEvent} message EndOfAlarmEvent
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      EndOfAlarmEvent.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults) {
              object.counter = 0;
              object.timestamp = 0;
          }
          if (message.counter != null && message.hasOwnProperty("counter"))
              object.counter = message.counter;
          if (message.timestamp != null && message.hasOwnProperty("timestamp"))
              object.timestamp = message.timestamp;
          return object;
      };
  
      /**
       * Converts this EndOfAlarmEvent to JSON.
       * @function toJSON
       * @memberof EndOfAlarmEvent
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      EndOfAlarmEvent.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for EndOfAlarmEvent
       * @function getTypeUrl
       * @memberof EndOfAlarmEvent
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      EndOfAlarmEvent.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/EndOfAlarmEvent";
      };
  
      return EndOfAlarmEvent;
  })();
  
  $root.TemperatureHistory = (function() {
  
      /**
       * Properties of a TemperatureHistory.
       * @exports ITemperatureHistory
       * @interface ITemperatureHistory
       * @property {Array.<number>|null} [temperature] TemperatureHistory temperature
       */
  
      /**
       * Constructs a new TemperatureHistory.
       * @exports TemperatureHistory
       * @classdesc Represents a TemperatureHistory.
       * @implements ITemperatureHistory
       * @constructor
       * @param {ITemperatureHistory=} [properties] Properties to set
       */
      function TemperatureHistory(properties) {
          this.temperature = [];
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * TemperatureHistory temperature.
       * @member {Array.<number>} temperature
       * @memberof TemperatureHistory
       * @instance
       */
      TemperatureHistory.prototype.temperature = $util.emptyArray;
  
      /**
       * Creates a new TemperatureHistory instance using the specified properties.
       * @function create
       * @memberof TemperatureHistory
       * @static
       * @param {ITemperatureHistory=} [properties] Properties to set
       * @returns {TemperatureHistory} TemperatureHistory instance
       */
      TemperatureHistory.create = function create(properties) {
          return new TemperatureHistory(properties);
      };
  
      /**
       * Encodes the specified TemperatureHistory message. Does not implicitly {@link TemperatureHistory.verify|verify} messages.
       * @function encode
       * @memberof TemperatureHistory
       * @static
       * @param {ITemperatureHistory} message TemperatureHistory message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      TemperatureHistory.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          if (message.temperature != null && message.temperature.length)
              for (var i = 0; i < message.temperature.length; ++i)
                  writer.uint32(/* id 1, wireType 0 =*/8).int32(message.temperature[i]);
          return writer;
      };
  
      /**
       * Encodes the specified TemperatureHistory message, length delimited. Does not implicitly {@link TemperatureHistory.verify|verify} messages.
       * @function encodeDelimited
       * @memberof TemperatureHistory
       * @static
       * @param {ITemperatureHistory} message TemperatureHistory message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      TemperatureHistory.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a TemperatureHistory message from the specified reader or buffer.
       * @function decode
       * @memberof TemperatureHistory
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {TemperatureHistory} TemperatureHistory
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      TemperatureHistory.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.TemperatureHistory();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      if (!(message.temperature && message.temperature.length))
                          message.temperature = [];
                      if ((tag & 7) === 2) {
                          var end2 = reader.uint32() + reader.pos;
                          while (reader.pos < end2)
                              message.temperature.push(reader.int32());
                      } else
                          message.temperature.push(reader.int32());
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          return message;
      };
  
      /**
       * Decodes a TemperatureHistory message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof TemperatureHistory
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {TemperatureHistory} TemperatureHistory
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      TemperatureHistory.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a TemperatureHistory message.
       * @function verify
       * @memberof TemperatureHistory
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      TemperatureHistory.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (message.temperature != null && message.hasOwnProperty("temperature")) {
              if (!Array.isArray(message.temperature))
                  return "temperature: array expected";
              for (var i = 0; i < message.temperature.length; ++i)
                  if (!$util.isInteger(message.temperature[i]))
                      return "temperature: integer[] expected";
          }
          return null;
      };
  
      /**
       * Creates a TemperatureHistory message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof TemperatureHistory
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {TemperatureHistory} TemperatureHistory
       */
      TemperatureHistory.fromObject = function fromObject(object) {
          if (object instanceof $root.TemperatureHistory)
              return object;
          var message = new $root.TemperatureHistory();
          if (object.temperature) {
              if (!Array.isArray(object.temperature))
                  throw TypeError(".TemperatureHistory.temperature: array expected");
              message.temperature = [];
              for (var i = 0; i < object.temperature.length; ++i)
                  message.temperature[i] = object.temperature[i] | 0;
          }
          return message;
      };
  
      /**
       * Creates a plain object from a TemperatureHistory message. Also converts values to other types if specified.
       * @function toObject
       * @memberof TemperatureHistory
       * @static
       * @param {TemperatureHistory} message TemperatureHistory
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      TemperatureHistory.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.arrays || options.defaults)
              object.temperature = [];
          if (message.temperature && message.temperature.length) {
              object.temperature = [];
              for (var j = 0; j < message.temperature.length; ++j)
                  object.temperature[j] = message.temperature[j];
          }
          return object;
      };
  
      /**
       * Converts this TemperatureHistory to JSON.
       * @function toJSON
       * @memberof TemperatureHistory
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      TemperatureHistory.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for TemperatureHistory
       * @function getTypeUrl
       * @memberof TemperatureHistory
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      TemperatureHistory.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/TemperatureHistory";
      };
  
      return TemperatureHistory;
  })();
  
  $root.HumidityHistory = (function() {
  
      /**
       * Properties of a HumidityHistory.
       * @exports IHumidityHistory
       * @interface IHumidityHistory
       * @property {Array.<number>|null} [humidity] HumidityHistory humidity
       */
  
      /**
       * Constructs a new HumidityHistory.
       * @exports HumidityHistory
       * @classdesc Represents a HumidityHistory.
       * @implements IHumidityHistory
       * @constructor
       * @param {IHumidityHistory=} [properties] Properties to set
       */
      function HumidityHistory(properties) {
          this.humidity = [];
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * HumidityHistory humidity.
       * @member {Array.<number>} humidity
       * @memberof HumidityHistory
       * @instance
       */
      HumidityHistory.prototype.humidity = $util.emptyArray;
  
      /**
       * Creates a new HumidityHistory instance using the specified properties.
       * @function create
       * @memberof HumidityHistory
       * @static
       * @param {IHumidityHistory=} [properties] Properties to set
       * @returns {HumidityHistory} HumidityHistory instance
       */
      HumidityHistory.create = function create(properties) {
          return new HumidityHistory(properties);
      };
  
      /**
       * Encodes the specified HumidityHistory message. Does not implicitly {@link HumidityHistory.verify|verify} messages.
       * @function encode
       * @memberof HumidityHistory
       * @static
       * @param {IHumidityHistory} message HumidityHistory message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      HumidityHistory.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          if (message.humidity != null && message.humidity.length)
              for (var i = 0; i < message.humidity.length; ++i)
                  writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.humidity[i]);
          return writer;
      };
  
      /**
       * Encodes the specified HumidityHistory message, length delimited. Does not implicitly {@link HumidityHistory.verify|verify} messages.
       * @function encodeDelimited
       * @memberof HumidityHistory
       * @static
       * @param {IHumidityHistory} message HumidityHistory message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      HumidityHistory.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a HumidityHistory message from the specified reader or buffer.
       * @function decode
       * @memberof HumidityHistory
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {HumidityHistory} HumidityHistory
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      HumidityHistory.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.HumidityHistory();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      if (!(message.humidity && message.humidity.length))
                          message.humidity = [];
                      if ((tag & 7) === 2) {
                          var end2 = reader.uint32() + reader.pos;
                          while (reader.pos < end2)
                              message.humidity.push(reader.uint32());
                      } else
                          message.humidity.push(reader.uint32());
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          return message;
      };
  
      /**
       * Decodes a HumidityHistory message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof HumidityHistory
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {HumidityHistory} HumidityHistory
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      HumidityHistory.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a HumidityHistory message.
       * @function verify
       * @memberof HumidityHistory
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      HumidityHistory.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (message.humidity != null && message.hasOwnProperty("humidity")) {
              if (!Array.isArray(message.humidity))
                  return "humidity: array expected";
              for (var i = 0; i < message.humidity.length; ++i)
                  if (!$util.isInteger(message.humidity[i]))
                      return "humidity: integer[] expected";
          }
          return null;
      };
  
      /**
       * Creates a HumidityHistory message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof HumidityHistory
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {HumidityHistory} HumidityHistory
       */
      HumidityHistory.fromObject = function fromObject(object) {
          if (object instanceof $root.HumidityHistory)
              return object;
          var message = new $root.HumidityHistory();
          if (object.humidity) {
              if (!Array.isArray(object.humidity))
                  throw TypeError(".HumidityHistory.humidity: array expected");
              message.humidity = [];
              for (var i = 0; i < object.humidity.length; ++i)
                  message.humidity[i] = object.humidity[i] >>> 0;
          }
          return message;
      };
  
      /**
       * Creates a plain object from a HumidityHistory message. Also converts values to other types if specified.
       * @function toObject
       * @memberof HumidityHistory
       * @static
       * @param {HumidityHistory} message HumidityHistory
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      HumidityHistory.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.arrays || options.defaults)
              object.humidity = [];
          if (message.humidity && message.humidity.length) {
              object.humidity = [];
              for (var j = 0; j < message.humidity.length; ++j)
                  object.humidity[j] = message.humidity[j];
          }
          return object;
      };
  
      /**
       * Converts this HumidityHistory to JSON.
       * @function toJSON
       * @memberof HumidityHistory
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      HumidityHistory.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for HumidityHistory
       * @function getTypeUrl
       * @memberof HumidityHistory
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      HumidityHistory.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/HumidityHistory";
      };
  
      return HumidityHistory;
  })();
  
  $root.Metadata = (function() {
  
      /**
       * Properties of a Metadata.
       * @exports IMetadata
       * @interface IMetadata
       * @property {number} uptime Metadata uptime
       * @property {number} magicNo Metadata magicNo
       */
  
      /**
       * Constructs a new Metadata.
       * @exports Metadata
       * @classdesc Represents a Metadata.
       * @implements IMetadata
       * @constructor
       * @param {IMetadata=} [properties] Properties to set
       */
      function Metadata(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * Metadata uptime.
       * @member {number} uptime
       * @memberof Metadata
       * @instance
       */
      Metadata.prototype.uptime = 0;
  
      /**
       * Metadata magicNo.
       * @member {number} magicNo
       * @memberof Metadata
       * @instance
       */
      Metadata.prototype.magicNo = 0;
  
      /**
       * Creates a new Metadata instance using the specified properties.
       * @function create
       * @memberof Metadata
       * @static
       * @param {IMetadata=} [properties] Properties to set
       * @returns {Metadata} Metadata instance
       */
      Metadata.create = function create(properties) {
          return new Metadata(properties);
      };
  
      /**
       * Encodes the specified Metadata message. Does not implicitly {@link Metadata.verify|verify} messages.
       * @function encode
       * @memberof Metadata
       * @static
       * @param {IMetadata} message Metadata message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      Metadata.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.uptime);
          writer.uint32(/* id 2, wireType 0 =*/16).uint32(message.magicNo);
          return writer;
      };
  
      /**
       * Encodes the specified Metadata message, length delimited. Does not implicitly {@link Metadata.verify|verify} messages.
       * @function encodeDelimited
       * @memberof Metadata
       * @static
       * @param {IMetadata} message Metadata message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      Metadata.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a Metadata message from the specified reader or buffer.
       * @function decode
       * @memberof Metadata
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {Metadata} Metadata
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      Metadata.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.Metadata();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.uptime = reader.uint32();
                      break;
                  }
              case 2: {
                      message.magicNo = reader.uint32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("uptime"))
              throw $util.ProtocolError("missing required 'uptime'", { instance: message });
          if (!message.hasOwnProperty("magicNo"))
              throw $util.ProtocolError("missing required 'magicNo'", { instance: message });
          return message;
      };
  
      /**
       * Decodes a Metadata message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof Metadata
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {Metadata} Metadata
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      Metadata.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a Metadata message.
       * @function verify
       * @memberof Metadata
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      Metadata.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isInteger(message.uptime))
              return "uptime: integer expected";
          if (!$util.isInteger(message.magicNo))
              return "magicNo: integer expected";
          return null;
      };
  
      /**
       * Creates a Metadata message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof Metadata
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {Metadata} Metadata
       */
      Metadata.fromObject = function fromObject(object) {
          if (object instanceof $root.Metadata)
              return object;
          var message = new $root.Metadata();
          if (object.uptime != null)
              message.uptime = object.uptime >>> 0;
          if (object.magicNo != null)
              message.magicNo = object.magicNo >>> 0;
          return message;
      };
  
      /**
       * Creates a plain object from a Metadata message. Also converts values to other types if specified.
       * @function toObject
       * @memberof Metadata
       * @static
       * @param {Metadata} message Metadata
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      Metadata.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults) {
              object.uptime = 0;
              object.magicNo = 0;
          }
          if (message.uptime != null && message.hasOwnProperty("uptime"))
              object.uptime = message.uptime;
          if (message.magicNo != null && message.hasOwnProperty("magicNo"))
              object.magicNo = message.magicNo;
          return object;
      };
  
      /**
       * Converts this Metadata to JSON.
       * @function toJSON
       * @memberof Metadata
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      Metadata.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for Metadata
       * @function getTypeUrl
       * @memberof Metadata
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      Metadata.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/Metadata";
      };
  
      return Metadata;
  })();
  
  $root.BracketOpenEvent = (function() {
  
      /**
       * Properties of a BracketOpenEvent.
       * @exports IBracketOpenEvent
       * @interface IBracketOpenEvent
       * @property {number} timestamp BracketOpenEvent timestamp
       */
  
      /**
       * Constructs a new BracketOpenEvent.
       * @exports BracketOpenEvent
       * @classdesc Represents a BracketOpenEvent.
       * @implements IBracketOpenEvent
       * @constructor
       * @param {IBracketOpenEvent=} [properties] Properties to set
       */
      function BracketOpenEvent(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * BracketOpenEvent timestamp.
       * @member {number} timestamp
       * @memberof BracketOpenEvent
       * @instance
       */
      BracketOpenEvent.prototype.timestamp = 0;
  
      /**
       * Creates a new BracketOpenEvent instance using the specified properties.
       * @function create
       * @memberof BracketOpenEvent
       * @static
       * @param {IBracketOpenEvent=} [properties] Properties to set
       * @returns {BracketOpenEvent} BracketOpenEvent instance
       */
      BracketOpenEvent.create = function create(properties) {
          return new BracketOpenEvent(properties);
      };
  
      /**
       * Encodes the specified BracketOpenEvent message. Does not implicitly {@link BracketOpenEvent.verify|verify} messages.
       * @function encode
       * @memberof BracketOpenEvent
       * @static
       * @param {IBracketOpenEvent} message BracketOpenEvent message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      BracketOpenEvent.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.timestamp);
          return writer;
      };
  
      /**
       * Encodes the specified BracketOpenEvent message, length delimited. Does not implicitly {@link BracketOpenEvent.verify|verify} messages.
       * @function encodeDelimited
       * @memberof BracketOpenEvent
       * @static
       * @param {IBracketOpenEvent} message BracketOpenEvent message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      BracketOpenEvent.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a BracketOpenEvent message from the specified reader or buffer.
       * @function decode
       * @memberof BracketOpenEvent
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {BracketOpenEvent} BracketOpenEvent
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      BracketOpenEvent.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.BracketOpenEvent();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.timestamp = reader.uint32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("timestamp"))
              throw $util.ProtocolError("missing required 'timestamp'", { instance: message });
          return message;
      };
  
      /**
       * Decodes a BracketOpenEvent message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof BracketOpenEvent
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {BracketOpenEvent} BracketOpenEvent
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      BracketOpenEvent.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a BracketOpenEvent message.
       * @function verify
       * @memberof BracketOpenEvent
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      BracketOpenEvent.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isInteger(message.timestamp))
              return "timestamp: integer expected";
          return null;
      };
  
      /**
       * Creates a BracketOpenEvent message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof BracketOpenEvent
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {BracketOpenEvent} BracketOpenEvent
       */
      BracketOpenEvent.fromObject = function fromObject(object) {
          if (object instanceof $root.BracketOpenEvent)
              return object;
          var message = new $root.BracketOpenEvent();
          if (object.timestamp != null)
              message.timestamp = object.timestamp >>> 0;
          return message;
      };
  
      /**
       * Creates a plain object from a BracketOpenEvent message. Also converts values to other types if specified.
       * @function toObject
       * @memberof BracketOpenEvent
       * @static
       * @param {BracketOpenEvent} message BracketOpenEvent
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      BracketOpenEvent.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults)
              object.timestamp = 0;
          if (message.timestamp != null && message.hasOwnProperty("timestamp"))
              object.timestamp = message.timestamp;
          return object;
      };
  
      /**
       * Converts this BracketOpenEvent to JSON.
       * @function toJSON
       * @memberof BracketOpenEvent
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      BracketOpenEvent.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for BracketOpenEvent
       * @function getTypeUrl
       * @memberof BracketOpenEvent
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      BracketOpenEvent.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/BracketOpenEvent";
      };
  
      return BracketOpenEvent;
  })();
  
  $root.BracketOpenEventEnd = (function() {
  
      /**
       * Properties of a BracketOpenEventEnd.
       * @exports IBracketOpenEventEnd
       * @interface IBracketOpenEventEnd
       * @property {number} timestamp BracketOpenEventEnd timestamp
       */
  
      /**
       * Constructs a new BracketOpenEventEnd.
       * @exports BracketOpenEventEnd
       * @classdesc Represents a BracketOpenEventEnd.
       * @implements IBracketOpenEventEnd
       * @constructor
       * @param {IBracketOpenEventEnd=} [properties] Properties to set
       */
      function BracketOpenEventEnd(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * BracketOpenEventEnd timestamp.
       * @member {number} timestamp
       * @memberof BracketOpenEventEnd
       * @instance
       */
      BracketOpenEventEnd.prototype.timestamp = 0;
  
      /**
       * Creates a new BracketOpenEventEnd instance using the specified properties.
       * @function create
       * @memberof BracketOpenEventEnd
       * @static
       * @param {IBracketOpenEventEnd=} [properties] Properties to set
       * @returns {BracketOpenEventEnd} BracketOpenEventEnd instance
       */
      BracketOpenEventEnd.create = function create(properties) {
          return new BracketOpenEventEnd(properties);
      };
  
      /**
       * Encodes the specified BracketOpenEventEnd message. Does not implicitly {@link BracketOpenEventEnd.verify|verify} messages.
       * @function encode
       * @memberof BracketOpenEventEnd
       * @static
       * @param {IBracketOpenEventEnd} message BracketOpenEventEnd message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      BracketOpenEventEnd.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.timestamp);
          return writer;
      };
  
      /**
       * Encodes the specified BracketOpenEventEnd message, length delimited. Does not implicitly {@link BracketOpenEventEnd.verify|verify} messages.
       * @function encodeDelimited
       * @memberof BracketOpenEventEnd
       * @static
       * @param {IBracketOpenEventEnd} message BracketOpenEventEnd message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      BracketOpenEventEnd.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a BracketOpenEventEnd message from the specified reader or buffer.
       * @function decode
       * @memberof BracketOpenEventEnd
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {BracketOpenEventEnd} BracketOpenEventEnd
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      BracketOpenEventEnd.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.BracketOpenEventEnd();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.timestamp = reader.uint32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("timestamp"))
              throw $util.ProtocolError("missing required 'timestamp'", { instance: message });
          return message;
      };
  
      /**
       * Decodes a BracketOpenEventEnd message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof BracketOpenEventEnd
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {BracketOpenEventEnd} BracketOpenEventEnd
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      BracketOpenEventEnd.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a BracketOpenEventEnd message.
       * @function verify
       * @memberof BracketOpenEventEnd
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      BracketOpenEventEnd.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isInteger(message.timestamp))
              return "timestamp: integer expected";
          return null;
      };
  
      /**
       * Creates a BracketOpenEventEnd message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof BracketOpenEventEnd
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {BracketOpenEventEnd} BracketOpenEventEnd
       */
      BracketOpenEventEnd.fromObject = function fromObject(object) {
          if (object instanceof $root.BracketOpenEventEnd)
              return object;
          var message = new $root.BracketOpenEventEnd();
          if (object.timestamp != null)
              message.timestamp = object.timestamp >>> 0;
          return message;
      };
  
      /**
       * Creates a plain object from a BracketOpenEventEnd message. Also converts values to other types if specified.
       * @function toObject
       * @memberof BracketOpenEventEnd
       * @static
       * @param {BracketOpenEventEnd} message BracketOpenEventEnd
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      BracketOpenEventEnd.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults)
              object.timestamp = 0;
          if (message.timestamp != null && message.hasOwnProperty("timestamp"))
              object.timestamp = message.timestamp;
          return object;
      };
  
      /**
       * Converts this BracketOpenEventEnd to JSON.
       * @function toJSON
       * @memberof BracketOpenEventEnd
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      BracketOpenEventEnd.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for BracketOpenEventEnd
       * @function getTypeUrl
       * @memberof BracketOpenEventEnd
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      BracketOpenEventEnd.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/BracketOpenEventEnd";
      };
  
      return BracketOpenEventEnd;
  })();
  
  $root.SoundLevel = (function() {
  
      /**
       * Properties of a SoundLevel.
       * @exports ISoundLevel
       * @interface ISoundLevel
       * @property {number} level SoundLevel level
       * @property {number} timestamp SoundLevel timestamp
       */
  
      /**
       * Constructs a new SoundLevel.
       * @exports SoundLevel
       * @classdesc Represents a SoundLevel.
       * @implements ISoundLevel
       * @constructor
       * @param {ISoundLevel=} [properties] Properties to set
       */
      function SoundLevel(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * SoundLevel level.
       * @member {number} level
       * @memberof SoundLevel
       * @instance
       */
      SoundLevel.prototype.level = 0;
  
      /**
       * SoundLevel timestamp.
       * @member {number} timestamp
       * @memberof SoundLevel
       * @instance
       */
      SoundLevel.prototype.timestamp = 0;
  
      /**
       * Creates a new SoundLevel instance using the specified properties.
       * @function create
       * @memberof SoundLevel
       * @static
       * @param {ISoundLevel=} [properties] Properties to set
       * @returns {SoundLevel} SoundLevel instance
       */
      SoundLevel.create = function create(properties) {
          return new SoundLevel(properties);
      };
  
      /**
       * Encodes the specified SoundLevel message. Does not implicitly {@link SoundLevel.verify|verify} messages.
       * @function encode
       * @memberof SoundLevel
       * @static
       * @param {ISoundLevel} message SoundLevel message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      SoundLevel.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.level);
          writer.uint32(/* id 2, wireType 0 =*/16).uint32(message.timestamp);
          return writer;
      };
  
      /**
       * Encodes the specified SoundLevel message, length delimited. Does not implicitly {@link SoundLevel.verify|verify} messages.
       * @function encodeDelimited
       * @memberof SoundLevel
       * @static
       * @param {ISoundLevel} message SoundLevel message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      SoundLevel.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a SoundLevel message from the specified reader or buffer.
       * @function decode
       * @memberof SoundLevel
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {SoundLevel} SoundLevel
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      SoundLevel.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.SoundLevel();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.level = reader.uint32();
                      break;
                  }
              case 2: {
                      message.timestamp = reader.uint32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("level"))
              throw $util.ProtocolError("missing required 'level'", { instance: message });
          if (!message.hasOwnProperty("timestamp"))
              throw $util.ProtocolError("missing required 'timestamp'", { instance: message });
          return message;
      };
  
      /**
       * Decodes a SoundLevel message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof SoundLevel
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {SoundLevel} SoundLevel
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      SoundLevel.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a SoundLevel message.
       * @function verify
       * @memberof SoundLevel
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      SoundLevel.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isInteger(message.level))
              return "level: integer expected";
          if (!$util.isInteger(message.timestamp))
              return "timestamp: integer expected";
          return null;
      };
  
      /**
       * Creates a SoundLevel message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof SoundLevel
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {SoundLevel} SoundLevel
       */
      SoundLevel.fromObject = function fromObject(object) {
          if (object instanceof $root.SoundLevel)
              return object;
          var message = new $root.SoundLevel();
          if (object.level != null)
              message.level = object.level >>> 0;
          if (object.timestamp != null)
              message.timestamp = object.timestamp >>> 0;
          return message;
      };
  
      /**
       * Creates a plain object from a SoundLevel message. Also converts values to other types if specified.
       * @function toObject
       * @memberof SoundLevel
       * @static
       * @param {SoundLevel} message SoundLevel
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      SoundLevel.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults) {
              object.level = 0;
              object.timestamp = 0;
          }
          if (message.level != null && message.hasOwnProperty("level"))
              object.level = message.level;
          if (message.timestamp != null && message.hasOwnProperty("timestamp"))
              object.timestamp = message.timestamp;
          return object;
      };
  
      /**
       * Converts this SoundLevel to JSON.
       * @function toJSON
       * @memberof SoundLevel
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      SoundLevel.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for SoundLevel
       * @function getTypeUrl
       * @memberof SoundLevel
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      SoundLevel.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/SoundLevel";
      };
  
      return SoundLevel;
  })();
  
  $root.LightHistory = (function() {
  
      /**
       * Properties of a LightHistory.
       * @exports ILightHistory
       * @interface ILightHistory
       * @property {Array.<number>|null} [lightLevel] LightHistory lightLevel
       */
  
      /**
       * Constructs a new LightHistory.
       * @exports LightHistory
       * @classdesc Represents a LightHistory.
       * @implements ILightHistory
       * @constructor
       * @param {ILightHistory=} [properties] Properties to set
       */
      function LightHistory(properties) {
          this.lightLevel = [];
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * LightHistory lightLevel.
       * @member {Array.<number>} lightLevel
       * @memberof LightHistory
       * @instance
       */
      LightHistory.prototype.lightLevel = $util.emptyArray;
  
      /**
       * Creates a new LightHistory instance using the specified properties.
       * @function create
       * @memberof LightHistory
       * @static
       * @param {ILightHistory=} [properties] Properties to set
       * @returns {LightHistory} LightHistory instance
       */
      LightHistory.create = function create(properties) {
          return new LightHistory(properties);
      };
  
      /**
       * Encodes the specified LightHistory message. Does not implicitly {@link LightHistory.verify|verify} messages.
       * @function encode
       * @memberof LightHistory
       * @static
       * @param {ILightHistory} message LightHistory message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      LightHistory.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          if (message.lightLevel != null && message.lightLevel.length)
              for (var i = 0; i < message.lightLevel.length; ++i)
                  writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.lightLevel[i]);
          return writer;
      };
  
      /**
       * Encodes the specified LightHistory message, length delimited. Does not implicitly {@link LightHistory.verify|verify} messages.
       * @function encodeDelimited
       * @memberof LightHistory
       * @static
       * @param {ILightHistory} message LightHistory message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      LightHistory.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a LightHistory message from the specified reader or buffer.
       * @function decode
       * @memberof LightHistory
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {LightHistory} LightHistory
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      LightHistory.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.LightHistory();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      if (!(message.lightLevel && message.lightLevel.length))
                          message.lightLevel = [];
                      if ((tag & 7) === 2) {
                          var end2 = reader.uint32() + reader.pos;
                          while (reader.pos < end2)
                              message.lightLevel.push(reader.uint32());
                      } else
                          message.lightLevel.push(reader.uint32());
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          return message;
      };
  
      /**
       * Decodes a LightHistory message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof LightHistory
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {LightHistory} LightHistory
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      LightHistory.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a LightHistory message.
       * @function verify
       * @memberof LightHistory
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      LightHistory.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (message.lightLevel != null && message.hasOwnProperty("lightLevel")) {
              if (!Array.isArray(message.lightLevel))
                  return "lightLevel: array expected";
              for (var i = 0; i < message.lightLevel.length; ++i)
                  if (!$util.isInteger(message.lightLevel[i]))
                      return "lightLevel: integer[] expected";
          }
          return null;
      };
  
      /**
       * Creates a LightHistory message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof LightHistory
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {LightHistory} LightHistory
       */
      LightHistory.fromObject = function fromObject(object) {
          if (object instanceof $root.LightHistory)
              return object;
          var message = new $root.LightHistory();
          if (object.lightLevel) {
              if (!Array.isArray(object.lightLevel))
                  throw TypeError(".LightHistory.lightLevel: array expected");
              message.lightLevel = [];
              for (var i = 0; i < object.lightLevel.length; ++i)
                  message.lightLevel[i] = object.lightLevel[i] >>> 0;
          }
          return message;
      };
  
      /**
       * Creates a plain object from a LightHistory message. Also converts values to other types if specified.
       * @function toObject
       * @memberof LightHistory
       * @static
       * @param {LightHistory} message LightHistory
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      LightHistory.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.arrays || options.defaults)
              object.lightLevel = [];
          if (message.lightLevel && message.lightLevel.length) {
              object.lightLevel = [];
              for (var j = 0; j < message.lightLevel.length; ++j)
                  object.lightLevel[j] = message.lightLevel[j];
          }
          return object;
      };
  
      /**
       * Converts this LightHistory to JSON.
       * @function toJSON
       * @memberof LightHistory
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      LightHistory.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for LightHistory
       * @function getTypeUrl
       * @memberof LightHistory
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      LightHistory.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/LightHistory";
      };
  
      return LightHistory;
  })();
  
  $root.WaterAlarm = (function() {
  
      /**
       * Properties of a WaterAlarm.
       * @exports IWaterAlarm
       * @interface IWaterAlarm
       * @property {number} timestamp WaterAlarm timestamp
       * @property {number} temperature WaterAlarm temperature
       * @property {number} humidity WaterAlarm humidity
       */
  
      /**
       * Constructs a new WaterAlarm.
       * @exports WaterAlarm
       * @classdesc Represents a WaterAlarm.
       * @implements IWaterAlarm
       * @constructor
       * @param {IWaterAlarm=} [properties] Properties to set
       */
      function WaterAlarm(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * WaterAlarm timestamp.
       * @member {number} timestamp
       * @memberof WaterAlarm
       * @instance
       */
      WaterAlarm.prototype.timestamp = 0;
  
      /**
       * WaterAlarm temperature.
       * @member {number} temperature
       * @memberof WaterAlarm
       * @instance
       */
      WaterAlarm.prototype.temperature = 0;
  
      /**
       * WaterAlarm humidity.
       * @member {number} humidity
       * @memberof WaterAlarm
       * @instance
       */
      WaterAlarm.prototype.humidity = 0;
  
      /**
       * Creates a new WaterAlarm instance using the specified properties.
       * @function create
       * @memberof WaterAlarm
       * @static
       * @param {IWaterAlarm=} [properties] Properties to set
       * @returns {WaterAlarm} WaterAlarm instance
       */
      WaterAlarm.create = function create(properties) {
          return new WaterAlarm(properties);
      };
  
      /**
       * Encodes the specified WaterAlarm message. Does not implicitly {@link WaterAlarm.verify|verify} messages.
       * @function encode
       * @memberof WaterAlarm
       * @static
       * @param {IWaterAlarm} message WaterAlarm message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      WaterAlarm.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.timestamp);
          writer.uint32(/* id 2, wireType 0 =*/16).int32(message.temperature);
          writer.uint32(/* id 3, wireType 0 =*/24).uint32(message.humidity);
          return writer;
      };
  
      /**
       * Encodes the specified WaterAlarm message, length delimited. Does not implicitly {@link WaterAlarm.verify|verify} messages.
       * @function encodeDelimited
       * @memberof WaterAlarm
       * @static
       * @param {IWaterAlarm} message WaterAlarm message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      WaterAlarm.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a WaterAlarm message from the specified reader or buffer.
       * @function decode
       * @memberof WaterAlarm
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {WaterAlarm} WaterAlarm
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      WaterAlarm.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.WaterAlarm();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.timestamp = reader.uint32();
                      break;
                  }
              case 2: {
                      message.temperature = reader.int32();
                      break;
                  }
              case 3: {
                      message.humidity = reader.uint32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("timestamp"))
              throw $util.ProtocolError("missing required 'timestamp'", { instance: message });
          if (!message.hasOwnProperty("temperature"))
              throw $util.ProtocolError("missing required 'temperature'", { instance: message });
          if (!message.hasOwnProperty("humidity"))
              throw $util.ProtocolError("missing required 'humidity'", { instance: message });
          return message;
      };
  
      /**
       * Decodes a WaterAlarm message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof WaterAlarm
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {WaterAlarm} WaterAlarm
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      WaterAlarm.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a WaterAlarm message.
       * @function verify
       * @memberof WaterAlarm
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      WaterAlarm.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isInteger(message.timestamp))
              return "timestamp: integer expected";
          if (!$util.isInteger(message.temperature))
              return "temperature: integer expected";
          if (!$util.isInteger(message.humidity))
              return "humidity: integer expected";
          return null;
      };
  
      /**
       * Creates a WaterAlarm message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof WaterAlarm
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {WaterAlarm} WaterAlarm
       */
      WaterAlarm.fromObject = function fromObject(object) {
          if (object instanceof $root.WaterAlarm)
              return object;
          var message = new $root.WaterAlarm();
          if (object.timestamp != null)
              message.timestamp = object.timestamp >>> 0;
          if (object.temperature != null)
              message.temperature = object.temperature | 0;
          if (object.humidity != null)
              message.humidity = object.humidity >>> 0;
          return message;
      };
  
      /**
       * Creates a plain object from a WaterAlarm message. Also converts values to other types if specified.
       * @function toObject
       * @memberof WaterAlarm
       * @static
       * @param {WaterAlarm} message WaterAlarm
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      WaterAlarm.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults) {
              object.timestamp = 0;
              object.temperature = 0;
              object.humidity = 0;
          }
          if (message.timestamp != null && message.hasOwnProperty("timestamp"))
              object.timestamp = message.timestamp;
          if (message.temperature != null && message.hasOwnProperty("temperature"))
              object.temperature = message.temperature;
          if (message.humidity != null && message.hasOwnProperty("humidity"))
              object.humidity = message.humidity;
          return object;
      };
  
      /**
       * Converts this WaterAlarm to JSON.
       * @function toJSON
       * @memberof WaterAlarm
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      WaterAlarm.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for WaterAlarm
       * @function getTypeUrl
       * @memberof WaterAlarm
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      WaterAlarm.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/WaterAlarm";
      };
  
      return WaterAlarm;
  })();
  
  $root.WaterAlarmEnd = (function() {
  
      /**
       * Properties of a WaterAlarmEnd.
       * @exports IWaterAlarmEnd
       * @interface IWaterAlarmEnd
       * @property {number} timestamp WaterAlarmEnd timestamp
       */
  
      /**
       * Constructs a new WaterAlarmEnd.
       * @exports WaterAlarmEnd
       * @classdesc Represents a WaterAlarmEnd.
       * @implements IWaterAlarmEnd
       * @constructor
       * @param {IWaterAlarmEnd=} [properties] Properties to set
       */
      function WaterAlarmEnd(properties) {
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * WaterAlarmEnd timestamp.
       * @member {number} timestamp
       * @memberof WaterAlarmEnd
       * @instance
       */
      WaterAlarmEnd.prototype.timestamp = 0;
  
      /**
       * Creates a new WaterAlarmEnd instance using the specified properties.
       * @function create
       * @memberof WaterAlarmEnd
       * @static
       * @param {IWaterAlarmEnd=} [properties] Properties to set
       * @returns {WaterAlarmEnd} WaterAlarmEnd instance
       */
      WaterAlarmEnd.create = function create(properties) {
          return new WaterAlarmEnd(properties);
      };
  
      /**
       * Encodes the specified WaterAlarmEnd message. Does not implicitly {@link WaterAlarmEnd.verify|verify} messages.
       * @function encode
       * @memberof WaterAlarmEnd
       * @static
       * @param {IWaterAlarmEnd} message WaterAlarmEnd message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      WaterAlarmEnd.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          writer.uint32(/* id 1, wireType 0 =*/8).uint32(message.timestamp);
          return writer;
      };
  
      /**
       * Encodes the specified WaterAlarmEnd message, length delimited. Does not implicitly {@link WaterAlarmEnd.verify|verify} messages.
       * @function encodeDelimited
       * @memberof WaterAlarmEnd
       * @static
       * @param {IWaterAlarmEnd} message WaterAlarmEnd message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      WaterAlarmEnd.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes a WaterAlarmEnd message from the specified reader or buffer.
       * @function decode
       * @memberof WaterAlarmEnd
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {WaterAlarmEnd} WaterAlarmEnd
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      WaterAlarmEnd.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.WaterAlarmEnd();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.timestamp = reader.uint32();
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          if (!message.hasOwnProperty("timestamp"))
              throw $util.ProtocolError("missing required 'timestamp'", { instance: message });
          return message;
      };
  
      /**
       * Decodes a WaterAlarmEnd message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof WaterAlarmEnd
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {WaterAlarmEnd} WaterAlarmEnd
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      WaterAlarmEnd.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies a WaterAlarmEnd message.
       * @function verify
       * @memberof WaterAlarmEnd
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      WaterAlarmEnd.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (!$util.isInteger(message.timestamp))
              return "timestamp: integer expected";
          return null;
      };
  
      /**
       * Creates a WaterAlarmEnd message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof WaterAlarmEnd
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {WaterAlarmEnd} WaterAlarmEnd
       */
      WaterAlarmEnd.fromObject = function fromObject(object) {
          if (object instanceof $root.WaterAlarmEnd)
              return object;
          var message = new $root.WaterAlarmEnd();
          if (object.timestamp != null)
              message.timestamp = object.timestamp >>> 0;
          return message;
      };
  
      /**
       * Creates a plain object from a WaterAlarmEnd message. Also converts values to other types if specified.
       * @function toObject
       * @memberof WaterAlarmEnd
       * @static
       * @param {WaterAlarmEnd} message WaterAlarmEnd
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      WaterAlarmEnd.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.defaults)
              object.timestamp = 0;
          if (message.timestamp != null && message.hasOwnProperty("timestamp"))
              object.timestamp = message.timestamp;
          return object;
      };
  
      /**
       * Converts this WaterAlarmEnd to JSON.
       * @function toJSON
       * @memberof WaterAlarmEnd
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      WaterAlarmEnd.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for WaterAlarmEnd
       * @function getTypeUrl
       * @memberof WaterAlarmEnd
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      WaterAlarmEnd.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/WaterAlarmEnd";
      };
  
      return WaterAlarmEnd;
  })();
  
  $root.Uplink = (function() {
  
      /**
       * Properties of an Uplink.
       * @exports IUplink
       * @interface IUplink
       * @property {IHeartbeat|null} [heartbeat] Uplink heartbeat
       * @property {Array.<ISmokeSensorEvent>|null} [smokeSensorEvent] Uplink smokeSensorEvent
       * @property {IEndOfAlarmEvent|null} [endOfAlarm] Uplink endOfAlarm
       * @property {IMetadata|null} [metadata] Uplink metadata
       * @property {ITemperatureHistory|null} [temperatureHistory] Uplink temperatureHistory
       * @property {IUnknownSmokeSensorEvent|null} [unknownSmokeSensorEvent] Uplink unknownSmokeSensorEvent
       * @property {IBracketOpenEvent|null} [bracketOpenEvent] Uplink bracketOpenEvent
       * @property {IBracketOpenEventEnd|null} [bracketOpenEventEnd] Uplink bracketOpenEventEnd
       * @property {ISoundLevel|null} [soundLevel] Uplink soundLevel
       * @property {IWaterAlarm|null} [waterAlarm] Uplink waterAlarm
       * @property {IWaterAlarmEnd|null} [waterAlarmEnd] Uplink waterAlarmEnd
       * @property {IHumidityHistory|null} [humidityHistory] Uplink humidityHistory
       * @property {ILightHistory|null} [lightHistory] Uplink lightHistory
       * @property {IAnnouncement|null} [announcement] Uplink announcement
       * @property {ISoftwareAssertion|null} [softwareAssertion] Uplink softwareAssertion
       */
  
      /**
       * Constructs a new Uplink.
       * @exports Uplink
       * @classdesc Represents an Uplink.
       * @implements IUplink
       * @constructor
       * @param {IUplink=} [properties] Properties to set
       */
      function Uplink(properties) {
          this.smokeSensorEvent = [];
          if (properties)
              for (var keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                  if (properties[keys[i]] != null)
                      this[keys[i]] = properties[keys[i]];
      }
  
      /**
       * Uplink heartbeat.
       * @member {IHeartbeat|null|undefined} heartbeat
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.heartbeat = null;
  
      /**
       * Uplink smokeSensorEvent.
       * @member {Array.<ISmokeSensorEvent>} smokeSensorEvent
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.smokeSensorEvent = $util.emptyArray;
  
      /**
       * Uplink endOfAlarm.
       * @member {IEndOfAlarmEvent|null|undefined} endOfAlarm
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.endOfAlarm = null;
  
      /**
       * Uplink metadata.
       * @member {IMetadata|null|undefined} metadata
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.metadata = null;
  
      /**
       * Uplink temperatureHistory.
       * @member {ITemperatureHistory|null|undefined} temperatureHistory
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.temperatureHistory = null;
  
      /**
       * Uplink unknownSmokeSensorEvent.
       * @member {IUnknownSmokeSensorEvent|null|undefined} unknownSmokeSensorEvent
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.unknownSmokeSensorEvent = null;
  
      /**
       * Uplink bracketOpenEvent.
       * @member {IBracketOpenEvent|null|undefined} bracketOpenEvent
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.bracketOpenEvent = null;
  
      /**
       * Uplink bracketOpenEventEnd.
       * @member {IBracketOpenEventEnd|null|undefined} bracketOpenEventEnd
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.bracketOpenEventEnd = null;
  
      /**
       * Uplink soundLevel.
       * @member {ISoundLevel|null|undefined} soundLevel
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.soundLevel = null;
  
      /**
       * Uplink waterAlarm.
       * @member {IWaterAlarm|null|undefined} waterAlarm
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.waterAlarm = null;
  
      /**
       * Uplink waterAlarmEnd.
       * @member {IWaterAlarmEnd|null|undefined} waterAlarmEnd
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.waterAlarmEnd = null;
  
      /**
       * Uplink humidityHistory.
       * @member {IHumidityHistory|null|undefined} humidityHistory
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.humidityHistory = null;
  
      /**
       * Uplink lightHistory.
       * @member {ILightHistory|null|undefined} lightHistory
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.lightHistory = null;
  
      /**
       * Uplink announcement.
       * @member {IAnnouncement|null|undefined} announcement
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.announcement = null;
  
      /**
       * Uplink softwareAssertion.
       * @member {ISoftwareAssertion|null|undefined} softwareAssertion
       * @memberof Uplink
       * @instance
       */
      Uplink.prototype.softwareAssertion = null;
  
      /**
       * Creates a new Uplink instance using the specified properties.
       * @function create
       * @memberof Uplink
       * @static
       * @param {IUplink=} [properties] Properties to set
       * @returns {Uplink} Uplink instance
       */
      Uplink.create = function create(properties) {
          return new Uplink(properties);
      };
  
      /**
       * Encodes the specified Uplink message. Does not implicitly {@link Uplink.verify|verify} messages.
       * @function encode
       * @memberof Uplink
       * @static
       * @param {IUplink} message Uplink message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      Uplink.encode = function encode(message, writer) {
          if (!writer)
              writer = $Writer.create();
          if (message.heartbeat != null && Object.hasOwnProperty.call(message, "heartbeat"))
              $root.Heartbeat.encode(message.heartbeat, writer.uint32(/* id 1, wireType 2 =*/10).fork()).ldelim();
          if (message.smokeSensorEvent != null && message.smokeSensorEvent.length)
              for (var i = 0; i < message.smokeSensorEvent.length; ++i)
                  $root.SmokeSensorEvent.encode(message.smokeSensorEvent[i], writer.uint32(/* id 2, wireType 2 =*/18).fork()).ldelim();
          if (message.endOfAlarm != null && Object.hasOwnProperty.call(message, "endOfAlarm"))
              $root.EndOfAlarmEvent.encode(message.endOfAlarm, writer.uint32(/* id 3, wireType 2 =*/26).fork()).ldelim();
          if (message.metadata != null && Object.hasOwnProperty.call(message, "metadata"))
              $root.Metadata.encode(message.metadata, writer.uint32(/* id 4, wireType 2 =*/34).fork()).ldelim();
          if (message.temperatureHistory != null && Object.hasOwnProperty.call(message, "temperatureHistory"))
              $root.TemperatureHistory.encode(message.temperatureHistory, writer.uint32(/* id 5, wireType 2 =*/42).fork()).ldelim();
          if (message.unknownSmokeSensorEvent != null && Object.hasOwnProperty.call(message, "unknownSmokeSensorEvent"))
              $root.UnknownSmokeSensorEvent.encode(message.unknownSmokeSensorEvent, writer.uint32(/* id 6, wireType 2 =*/50).fork()).ldelim();
          if (message.bracketOpenEvent != null && Object.hasOwnProperty.call(message, "bracketOpenEvent"))
              $root.BracketOpenEvent.encode(message.bracketOpenEvent, writer.uint32(/* id 7, wireType 2 =*/58).fork()).ldelim();
          if (message.bracketOpenEventEnd != null && Object.hasOwnProperty.call(message, "bracketOpenEventEnd"))
              $root.BracketOpenEventEnd.encode(message.bracketOpenEventEnd, writer.uint32(/* id 8, wireType 2 =*/66).fork()).ldelim();
          if (message.soundLevel != null && Object.hasOwnProperty.call(message, "soundLevel"))
              $root.SoundLevel.encode(message.soundLevel, writer.uint32(/* id 9, wireType 2 =*/74).fork()).ldelim();
          if (message.waterAlarm != null && Object.hasOwnProperty.call(message, "waterAlarm"))
              $root.WaterAlarm.encode(message.waterAlarm, writer.uint32(/* id 10, wireType 2 =*/82).fork()).ldelim();
          if (message.waterAlarmEnd != null && Object.hasOwnProperty.call(message, "waterAlarmEnd"))
              $root.WaterAlarmEnd.encode(message.waterAlarmEnd, writer.uint32(/* id 11, wireType 2 =*/90).fork()).ldelim();
          if (message.humidityHistory != null && Object.hasOwnProperty.call(message, "humidityHistory"))
              $root.HumidityHistory.encode(message.humidityHistory, writer.uint32(/* id 12, wireType 2 =*/98).fork()).ldelim();
          if (message.lightHistory != null && Object.hasOwnProperty.call(message, "lightHistory"))
              $root.LightHistory.encode(message.lightHistory, writer.uint32(/* id 13, wireType 2 =*/106).fork()).ldelim();
          if (message.announcement != null && Object.hasOwnProperty.call(message, "announcement"))
              $root.Announcement.encode(message.announcement, writer.uint32(/* id 16, wireType 2 =*/130).fork()).ldelim();
          if (message.softwareAssertion != null && Object.hasOwnProperty.call(message, "softwareAssertion"))
              $root.SoftwareAssertion.encode(message.softwareAssertion, writer.uint32(/* id 17, wireType 2 =*/138).fork()).ldelim();
          return writer;
      };
  
      /**
       * Encodes the specified Uplink message, length delimited. Does not implicitly {@link Uplink.verify|verify} messages.
       * @function encodeDelimited
       * @memberof Uplink
       * @static
       * @param {IUplink} message Uplink message or plain object to encode
       * @param {$protobuf.Writer} [writer] Writer to encode to
       * @returns {$protobuf.Writer} Writer
       */
      Uplink.encodeDelimited = function encodeDelimited(message, writer) {
          return this.encode(message, writer).ldelim();
      };
  
      /**
       * Decodes an Uplink message from the specified reader or buffer.
       * @function decode
       * @memberof Uplink
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @param {number} [length] Message length if known beforehand
       * @returns {Uplink} Uplink
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      Uplink.decode = function decode(reader, length) {
          if (!(reader instanceof $Reader))
              reader = $Reader.create(reader);
          var end = length === undefined ? reader.len : reader.pos + length, message = new $root.Uplink();
          while (reader.pos < end) {
              var tag = reader.uint32();
              switch (tag >>> 3) {
              case 1: {
                      message.heartbeat = $root.Heartbeat.decode(reader, reader.uint32());
                      break;
                  }
              case 2: {
                      if (!(message.smokeSensorEvent && message.smokeSensorEvent.length))
                          message.smokeSensorEvent = [];
                      message.smokeSensorEvent.push($root.SmokeSensorEvent.decode(reader, reader.uint32()));
                      break;
                  }
              case 3: {
                      message.endOfAlarm = $root.EndOfAlarmEvent.decode(reader, reader.uint32());
                      break;
                  }
              case 4: {
                      message.metadata = $root.Metadata.decode(reader, reader.uint32());
                      break;
                  }
              case 5: {
                      message.temperatureHistory = $root.TemperatureHistory.decode(reader, reader.uint32());
                      break;
                  }
              case 6: {
                      message.unknownSmokeSensorEvent = $root.UnknownSmokeSensorEvent.decode(reader, reader.uint32());
                      break;
                  }
              case 7: {
                      message.bracketOpenEvent = $root.BracketOpenEvent.decode(reader, reader.uint32());
                      break;
                  }
              case 8: {
                      message.bracketOpenEventEnd = $root.BracketOpenEventEnd.decode(reader, reader.uint32());
                      break;
                  }
              case 9: {
                      message.soundLevel = $root.SoundLevel.decode(reader, reader.uint32());
                      break;
                  }
              case 10: {
                      message.waterAlarm = $root.WaterAlarm.decode(reader, reader.uint32());
                      break;
                  }
              case 11: {
                      message.waterAlarmEnd = $root.WaterAlarmEnd.decode(reader, reader.uint32());
                      break;
                  }
              case 12: {
                      message.humidityHistory = $root.HumidityHistory.decode(reader, reader.uint32());
                      break;
                  }
              case 13: {
                      message.lightHistory = $root.LightHistory.decode(reader, reader.uint32());
                      break;
                  }
              case 16: {
                      message.announcement = $root.Announcement.decode(reader, reader.uint32());
                      break;
                  }
              case 17: {
                      message.softwareAssertion = $root.SoftwareAssertion.decode(reader, reader.uint32());
                      break;
                  }
              default:
                  reader.skipType(tag & 7);
                  break;
              }
          }
          return message;
      };
  
      /**
       * Decodes an Uplink message from the specified reader or buffer, length delimited.
       * @function decodeDelimited
       * @memberof Uplink
       * @static
       * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
       * @returns {Uplink} Uplink
       * @throws {Error} If the payload is not a reader or valid buffer
       * @throws {$protobuf.util.ProtocolError} If required fields are missing
       */
      Uplink.decodeDelimited = function decodeDelimited(reader) {
          if (!(reader instanceof $Reader))
              reader = new $Reader(reader);
          return this.decode(reader, reader.uint32());
      };
  
      /**
       * Verifies an Uplink message.
       * @function verify
       * @memberof Uplink
       * @static
       * @param {Object.<string,*>} message Plain object to verify
       * @returns {string|null} `null` if valid, otherwise the reason why it is not
       */
      Uplink.verify = function verify(message) {
          if (typeof message !== "object" || message === null)
              return "object expected";
          if (message.heartbeat != null && message.hasOwnProperty("heartbeat")) {
              var error = $root.Heartbeat.verify(message.heartbeat);
              if (error)
                  return "heartbeat." + error;
          }
          if (message.smokeSensorEvent != null && message.hasOwnProperty("smokeSensorEvent")) {
              if (!Array.isArray(message.smokeSensorEvent))
                  return "smokeSensorEvent: array expected";
              for (var i = 0; i < message.smokeSensorEvent.length; ++i) {
                  var error = $root.SmokeSensorEvent.verify(message.smokeSensorEvent[i]);
                  if (error)
                      return "smokeSensorEvent." + error;
              }
          }
          if (message.endOfAlarm != null && message.hasOwnProperty("endOfAlarm")) {
              var error = $root.EndOfAlarmEvent.verify(message.endOfAlarm);
              if (error)
                  return "endOfAlarm." + error;
          }
          if (message.metadata != null && message.hasOwnProperty("metadata")) {
              var error = $root.Metadata.verify(message.metadata);
              if (error)
                  return "metadata." + error;
          }
          if (message.temperatureHistory != null && message.hasOwnProperty("temperatureHistory")) {
              var error = $root.TemperatureHistory.verify(message.temperatureHistory);
              if (error)
                  return "temperatureHistory." + error;
          }
          if (message.unknownSmokeSensorEvent != null && message.hasOwnProperty("unknownSmokeSensorEvent")) {
              var error = $root.UnknownSmokeSensorEvent.verify(message.unknownSmokeSensorEvent);
              if (error)
                  return "unknownSmokeSensorEvent." + error;
          }
          if (message.bracketOpenEvent != null && message.hasOwnProperty("bracketOpenEvent")) {
              var error = $root.BracketOpenEvent.verify(message.bracketOpenEvent);
              if (error)
                  return "bracketOpenEvent." + error;
          }
          if (message.bracketOpenEventEnd != null && message.hasOwnProperty("bracketOpenEventEnd")) {
              var error = $root.BracketOpenEventEnd.verify(message.bracketOpenEventEnd);
              if (error)
                  return "bracketOpenEventEnd." + error;
          }
          if (message.soundLevel != null && message.hasOwnProperty("soundLevel")) {
              var error = $root.SoundLevel.verify(message.soundLevel);
              if (error)
                  return "soundLevel." + error;
          }
          if (message.waterAlarm != null && message.hasOwnProperty("waterAlarm")) {
              var error = $root.WaterAlarm.verify(message.waterAlarm);
              if (error)
                  return "waterAlarm." + error;
          }
          if (message.waterAlarmEnd != null && message.hasOwnProperty("waterAlarmEnd")) {
              var error = $root.WaterAlarmEnd.verify(message.waterAlarmEnd);
              if (error)
                  return "waterAlarmEnd." + error;
          }
          if (message.humidityHistory != null && message.hasOwnProperty("humidityHistory")) {
              var error = $root.HumidityHistory.verify(message.humidityHistory);
              if (error)
                  return "humidityHistory." + error;
          }
          if (message.lightHistory != null && message.hasOwnProperty("lightHistory")) {
              var error = $root.LightHistory.verify(message.lightHistory);
              if (error)
                  return "lightHistory." + error;
          }
          if (message.announcement != null && message.hasOwnProperty("announcement")) {
              var error = $root.Announcement.verify(message.announcement);
              if (error)
                  return "announcement." + error;
          }
          if (message.softwareAssertion != null && message.hasOwnProperty("softwareAssertion")) {
              var error = $root.SoftwareAssertion.verify(message.softwareAssertion);
              if (error)
                  return "softwareAssertion." + error;
          }
          return null;
      };
  
      /**
       * Creates an Uplink message from a plain object. Also converts values to their respective internal types.
       * @function fromObject
       * @memberof Uplink
       * @static
       * @param {Object.<string,*>} object Plain object
       * @returns {Uplink} Uplink
       */
      Uplink.fromObject = function fromObject(object) {
          if (object instanceof $root.Uplink)
              return object;
          var message = new $root.Uplink();
          if (object.heartbeat != null) {
              if (typeof object.heartbeat !== "object")
                  throw TypeError(".Uplink.heartbeat: object expected");
              message.heartbeat = $root.Heartbeat.fromObject(object.heartbeat);
          }
          if (object.smokeSensorEvent) {
              if (!Array.isArray(object.smokeSensorEvent))
                  throw TypeError(".Uplink.smokeSensorEvent: array expected");
              message.smokeSensorEvent = [];
              for (var i = 0; i < object.smokeSensorEvent.length; ++i) {
                  if (typeof object.smokeSensorEvent[i] !== "object")
                      throw TypeError(".Uplink.smokeSensorEvent: object expected");
                  message.smokeSensorEvent[i] = $root.SmokeSensorEvent.fromObject(object.smokeSensorEvent[i]);
              }
          }
          if (object.endOfAlarm != null) {
              if (typeof object.endOfAlarm !== "object")
                  throw TypeError(".Uplink.endOfAlarm: object expected");
              message.endOfAlarm = $root.EndOfAlarmEvent.fromObject(object.endOfAlarm);
          }
          if (object.metadata != null) {
              if (typeof object.metadata !== "object")
                  throw TypeError(".Uplink.metadata: object expected");
              message.metadata = $root.Metadata.fromObject(object.metadata);
          }
          if (object.temperatureHistory != null) {
              if (typeof object.temperatureHistory !== "object")
                  throw TypeError(".Uplink.temperatureHistory: object expected");
              message.temperatureHistory = $root.TemperatureHistory.fromObject(object.temperatureHistory);
          }
          if (object.unknownSmokeSensorEvent != null) {
              if (typeof object.unknownSmokeSensorEvent !== "object")
                  throw TypeError(".Uplink.unknownSmokeSensorEvent: object expected");
              message.unknownSmokeSensorEvent = $root.UnknownSmokeSensorEvent.fromObject(object.unknownSmokeSensorEvent);
          }
          if (object.bracketOpenEvent != null) {
              if (typeof object.bracketOpenEvent !== "object")
                  throw TypeError(".Uplink.bracketOpenEvent: object expected");
              message.bracketOpenEvent = $root.BracketOpenEvent.fromObject(object.bracketOpenEvent);
          }
          if (object.bracketOpenEventEnd != null) {
              if (typeof object.bracketOpenEventEnd !== "object")
                  throw TypeError(".Uplink.bracketOpenEventEnd: object expected");
              message.bracketOpenEventEnd = $root.BracketOpenEventEnd.fromObject(object.bracketOpenEventEnd);
          }
          if (object.soundLevel != null) {
              if (typeof object.soundLevel !== "object")
                  throw TypeError(".Uplink.soundLevel: object expected");
              message.soundLevel = $root.SoundLevel.fromObject(object.soundLevel);
          }
          if (object.waterAlarm != null) {
              if (typeof object.waterAlarm !== "object")
                  throw TypeError(".Uplink.waterAlarm: object expected");
              message.waterAlarm = $root.WaterAlarm.fromObject(object.waterAlarm);
          }
          if (object.waterAlarmEnd != null) {
              if (typeof object.waterAlarmEnd !== "object")
                  throw TypeError(".Uplink.waterAlarmEnd: object expected");
              message.waterAlarmEnd = $root.WaterAlarmEnd.fromObject(object.waterAlarmEnd);
          }
          if (object.humidityHistory != null) {
              if (typeof object.humidityHistory !== "object")
                  throw TypeError(".Uplink.humidityHistory: object expected");
              message.humidityHistory = $root.HumidityHistory.fromObject(object.humidityHistory);
          }
          if (object.lightHistory != null) {
              if (typeof object.lightHistory !== "object")
                  throw TypeError(".Uplink.lightHistory: object expected");
              message.lightHistory = $root.LightHistory.fromObject(object.lightHistory);
          }
          if (object.announcement != null) {
              if (typeof object.announcement !== "object")
                  throw TypeError(".Uplink.announcement: object expected");
              message.announcement = $root.Announcement.fromObject(object.announcement);
          }
          if (object.softwareAssertion != null) {
              if (typeof object.softwareAssertion !== "object")
                  throw TypeError(".Uplink.softwareAssertion: object expected");
              message.softwareAssertion = $root.SoftwareAssertion.fromObject(object.softwareAssertion);
          }
          return message;
      };
  
      /**
       * Creates a plain object from an Uplink message. Also converts values to other types if specified.
       * @function toObject
       * @memberof Uplink
       * @static
       * @param {Uplink} message Uplink
       * @param {$protobuf.IConversionOptions} [options] Conversion options
       * @returns {Object.<string,*>} Plain object
       */
      Uplink.toObject = function toObject(message, options) {
          if (!options)
              options = {};
          var object = {};
          if (options.arrays || options.defaults)
              object.smokeSensorEvent = [];
          if (options.defaults) {
              object.heartbeat = null;
              object.endOfAlarm = null;
              object.metadata = null;
              object.temperatureHistory = null;
              object.unknownSmokeSensorEvent = null;
              object.bracketOpenEvent = null;
              object.bracketOpenEventEnd = null;
              object.soundLevel = null;
              object.waterAlarm = null;
              object.waterAlarmEnd = null;
              object.humidityHistory = null;
              object.lightHistory = null;
              object.announcement = null;
              object.softwareAssertion = null;
          }
          if (message.heartbeat != null && message.hasOwnProperty("heartbeat"))
              object.heartbeat = $root.Heartbeat.toObject(message.heartbeat, options);
          if (message.smokeSensorEvent && message.smokeSensorEvent.length) {
              object.smokeSensorEvent = [];
              for (var j = 0; j < message.smokeSensorEvent.length; ++j)
                  object.smokeSensorEvent[j] = $root.SmokeSensorEvent.toObject(message.smokeSensorEvent[j], options);
          }
          if (message.endOfAlarm != null && message.hasOwnProperty("endOfAlarm"))
              object.endOfAlarm = $root.EndOfAlarmEvent.toObject(message.endOfAlarm, options);
          if (message.metadata != null && message.hasOwnProperty("metadata"))
              object.metadata = $root.Metadata.toObject(message.metadata, options);
          if (message.temperatureHistory != null && message.hasOwnProperty("temperatureHistory"))
              object.temperatureHistory = $root.TemperatureHistory.toObject(message.temperatureHistory, options);
          if (message.unknownSmokeSensorEvent != null && message.hasOwnProperty("unknownSmokeSensorEvent"))
              object.unknownSmokeSensorEvent = $root.UnknownSmokeSensorEvent.toObject(message.unknownSmokeSensorEvent, options);
          if (message.bracketOpenEvent != null && message.hasOwnProperty("bracketOpenEvent"))
              object.bracketOpenEvent = $root.BracketOpenEvent.toObject(message.bracketOpenEvent, options);
          if (message.bracketOpenEventEnd != null && message.hasOwnProperty("bracketOpenEventEnd"))
              object.bracketOpenEventEnd = $root.BracketOpenEventEnd.toObject(message.bracketOpenEventEnd, options);
          if (message.soundLevel != null && message.hasOwnProperty("soundLevel"))
              object.soundLevel = $root.SoundLevel.toObject(message.soundLevel, options);
          if (message.waterAlarm != null && message.hasOwnProperty("waterAlarm"))
              object.waterAlarm = $root.WaterAlarm.toObject(message.waterAlarm, options);
          if (message.waterAlarmEnd != null && message.hasOwnProperty("waterAlarmEnd"))
              object.waterAlarmEnd = $root.WaterAlarmEnd.toObject(message.waterAlarmEnd, options);
          if (message.humidityHistory != null && message.hasOwnProperty("humidityHistory"))
              object.humidityHistory = $root.HumidityHistory.toObject(message.humidityHistory, options);
          if (message.lightHistory != null && message.hasOwnProperty("lightHistory"))
              object.lightHistory = $root.LightHistory.toObject(message.lightHistory, options);
          if (message.announcement != null && message.hasOwnProperty("announcement"))
              object.announcement = $root.Announcement.toObject(message.announcement, options);
          if (message.softwareAssertion != null && message.hasOwnProperty("softwareAssertion"))
              object.softwareAssertion = $root.SoftwareAssertion.toObject(message.softwareAssertion, options);
          return object;
      };
  
      /**
       * Converts this Uplink to JSON.
       * @function toJSON
       * @memberof Uplink
       * @instance
       * @returns {Object.<string,*>} JSON object
       */
      Uplink.prototype.toJSON = function toJSON() {
          return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
      };
  
      /**
       * Gets the default type url for Uplink
       * @function getTypeUrl
       * @memberof Uplink
       * @static
       * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
       * @returns {string} The default type url
       */
      Uplink.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
          if (typeUrlPrefix === undefined) {
              typeUrlPrefix = "type.googleapis.com";
          }
          return typeUrlPrefix + "/Uplink";
      };
  
      return Uplink;
  })();
  
  /**
   * Decode uplink function
   *
   * @param {object} input
   * @param {number[]} input.bytes Byte array containing the uplink payload, e.g. [255, 230, 255, 0]
   * @param {number} input.fPort Uplink fPort.
   * @param {Record<string, string>} input.variables Object containing the configured device variables.
   *
   * @returns {{data: object}} Object representing the decoded payload.
   */
  function decodeUplink(input) {
    var decoded = $root.Uplink.decode(input.bytes, input.bytes.length);
    return { data: decoded.toJSON() };
  }
  
  // Export the function at the root
  module.exports = decodeUplink;
  
  },{"protobufjs/minimal":8}]},{},[19])(19)
  });
  