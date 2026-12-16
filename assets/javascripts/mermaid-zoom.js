(function () {
  function resize(svg) {
    var viewBox = svg.match(/viewBox="([\d.\-]+)\s+([\d.\-]+)\s+([\d.]+)\s+([\d.]+)"/);
    if (!viewBox) {
      return svg;
    }
    var width = viewBox[3];
    return svg.replace(/<svg\b([^>]*)>/, function (_, attrs) {
      var cleaned = attrs
        .replace(/\swidth="[^"]*"/, "")
        .replace(/\sheight="[^"]*"/, "")
        .replace(/\sstyle="[^"]*"/, "");
      return (
        "<svg" +
        cleaned +
        ' style="width:calc(var(--diagram-zoom, 1) * ' +
        width +
        'px);max-width:none;height:auto">'
      );
    });
  }

  function patch(api) {
    if (!api || !api.render || api.render.__diagramZoom) {
      return api;
    }
    var render = api.render.bind(api);
    api.render = function (id, text) {
      return render.apply(api, arguments).then(function (result) {
        if (result && typeof result.svg === "string") {
          result.svg = resize(result.svg);
        }
        return result;
      });
    };
    api.render.__diagramZoom = true;
    return api;
  }

  var current = window.mermaid;
  try {
    Object.defineProperty(window, "mermaid", {
      configurable: true,
      get: function () {
        return current;
      },
      set: function (value) {
        current = patch(value);
      },
    });
  } catch (error) {
    window.setInterval(function () {
      patch(window.mermaid);
    }, 30);
  }
  if (current) {
    patch(current);
  }

  function enclose(host) {
    if (!host || host.tagName === "PRE" || host.closest(".diagram-zoom")) {
      return;
    }
    var frame = document.createElement("div");
    frame.className = "diagram-zoom";
    var bar = document.createElement("div");
    bar.className = "diagram-zoom__bar";
    bar.innerHTML =
      "<span>Scroll or drag to move. Zoom to read the pipeline.</span>" +
      '<button type="button" data-z="in" aria-label="Zoom in">+</button>' +
      '<button type="button" data-z="out" aria-label="Zoom out">−</button>' +
      '<button type="button" data-z="reset" aria-label="Reset zoom">Reset</button>';
    var viewport = document.createElement("div");
    viewport.className = "diagram-zoom__viewport";
    host.parentNode.insertBefore(frame, host);
    frame.append(bar, viewport);
    viewport.append(host);
    host.style.setProperty("--diagram-zoom", "1");

    var scale = 1;
    bar.addEventListener("click", function (event) {
      var action = event.target.getAttribute("data-z");
      if (action === "in") {
        scale = Math.min(2.5, scale * 1.25);
      } else if (action === "out") {
        scale = Math.max(0.35, scale / 1.25);
      } else if (action === "reset") {
        scale = 1;
      } else {
        return;
      }
      host.style.setProperty("--diagram-zoom", String(scale));
    });

    var drag = null;
    viewport.addEventListener("pointerdown", function (event) {
      if (event.target.closest("button, a")) {
        return;
      }
      drag = {
        x: event.clientX,
        y: event.clientY,
        left: viewport.scrollLeft,
        top: viewport.scrollTop,
      };
      viewport.classList.add("is-dragging");
      viewport.setPointerCapture(event.pointerId);
    });
    viewport.addEventListener("pointermove", function (event) {
      if (!drag) {
        return;
      }
      viewport.scrollLeft = drag.left - (event.clientX - drag.x);
      viewport.scrollTop = drag.top - (event.clientY - drag.y);
    });
    function endDrag() {
      drag = null;
      viewport.classList.remove("is-dragging");
    }
    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);
  }

  function scan() {
    document.querySelectorAll("div.mermaid").forEach(enclose);
  }
  var timer = 0;
  new MutationObserver(function () {
    window.clearTimeout(timer);
    timer = window.setTimeout(scan, 50);
  }).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
