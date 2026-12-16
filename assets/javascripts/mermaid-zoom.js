(function () {
  var icons = {
    full:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>',
    fit:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5M8 12h8"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10l6 6 6-6"/></svg>',
    left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg>',
    right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l6 6-6 6"/></svg>',
    in: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M11 8v6M8 11h6M16 16l4 4"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M8 11h6M16 16l4 4"/></svg>',
  };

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
        "px);max-width:none;height:auto\">"
      );
    });
  }

  function patch(api) {
    if (!api || !api.render || api.render.__diagramZoom) {
      return api;
    }
    var render = api.render.bind(api);
    api.render = function () {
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

  function button(action, label) {
    return (
      '<button type="button" data-z="' +
      action +
      '" aria-label="' +
      label +
      '">' +
      icons[action] +
      "</button>"
    );
  }

  function enclose(host) {
    if (!host || host.tagName === "PRE" || host.closest(".diagram-zoom")) {
      return;
    }
    var frame = document.createElement("div");
    frame.className = "diagram-zoom";
    var title = document.createElement("p");
    title.className = "diagram-zoom__title";
    title.textContent = "The DevSecOps Controls";
    var viewport = document.createElement("div");
    viewport.className = "diagram-zoom__viewport";
    var controls = document.createElement("div");
    controls.className = "diagram-zoom__controls";
    controls.innerHTML =
      '<div class="diagram-zoom__tools">' +
      button("full", "Full page") +
      button("fit", "Fit diagram") +
      "</div>" +
      '<div class="diagram-zoom__pad">' +
      button("up", "Pan up") +
      button("left", "Pan left") +
      button("in", "Zoom in") +
      button("right", "Pan right") +
      button("down", "Pan down") +
      button("out", "Zoom out") +
      "</div>";

    host.parentNode.insertBefore(frame, host);
    frame.append(title, viewport, controls);
    viewport.append(host);
    host.style.setProperty("--diagram-zoom", "0.15");

    var scale = 0.15;
    function apply() {
      host.style.setProperty("--diagram-zoom", String(scale));
    }
    function place() {
      host.style.marginTop = "0px";
      host.style.marginLeft = "0px";
      var extraY = viewport.clientHeight - viewport.scrollHeight;
      var extraX = viewport.clientWidth - viewport.scrollWidth;
      if (extraY > 0) {
        host.style.marginTop = extraY / 2 + "px";
      }
      if (extraX > 0) {
        host.style.marginLeft = extraX / 2 + "px";
      }
    }
    function fit() {
      host.style.marginTop = "0px";
      host.style.marginLeft = "0px";
      host.style.setProperty("--diagram-zoom", "1");
      var box = getComputedStyle(viewport);
      var padX = parseFloat(box.paddingLeft) + parseFloat(box.paddingRight);
      var padY = parseFloat(box.paddingTop) + parseFloat(box.paddingBottom);
      var width = viewport.scrollWidth - padX;
      var height = viewport.scrollHeight - padY;
      var next = Math.min(
        (viewport.clientWidth - padX) / width,
        (viewport.clientHeight - padY) / height
      );
      scale = Math.max(0.05, Math.min(next || 0.15, 2.5));
      apply();
      viewport.scrollLeft = 0;
      viewport.scrollTop = 0;
      place();
    }
    function zoom(next) {
      var ratio = next / scale;
      var centerX = viewport.scrollLeft + viewport.clientWidth / 2;
      var centerY = viewport.scrollTop + viewport.clientHeight / 2;
      scale = next;
      apply();
      host.style.marginTop = "0px";
      host.style.marginLeft = "0px";
      viewport.scrollLeft = centerX * ratio - viewport.clientWidth / 2;
      viewport.scrollTop = centerY * ratio - viewport.clientHeight / 2;
    }
    function setFull(on) {
      frame.classList.toggle("is-full", on);
      document.body.style.overflow = on ? "hidden" : "";
      window.requestAnimationFrame(fit);
    }

    controls.addEventListener("click", function (event) {
      var target = event.target.closest("button");
      if (!target) {
        return;
      }
      var action = target.getAttribute("data-z");
      var step = 90;
      if (action === "in") {
        zoom(Math.min(2.5, scale * 1.25));
      } else if (action === "out") {
        zoom(Math.max(0.05, scale / 1.25));
      } else if (action === "fit") {
        fit();
      } else if (action === "full") {
        setFull(!frame.classList.contains("is-full"));
      } else if (action === "left") {
        viewport.scrollLeft -= step;
      } else if (action === "right") {
        viewport.scrollLeft += step;
      } else if (action === "up") {
        viewport.scrollTop -= step;
      } else if (action === "down") {
        viewport.scrollTop += step;
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && frame.classList.contains("is-full")) {
        setFull(false);
      }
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

    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(fit);
    });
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
