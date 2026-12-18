---
title: "Disable the default completion options in Python Typer CLI"
description:
    "A short guide to disable the default options such as install-completion and show-completion in Python Typer CLI, a popular CLI building
    tool"
pubDate: "2021-09-25"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "disable-the-default-completion-options-in-python-typer-cli"
tags:
    - "python"
    - "typer"
keywords:
    - "python"
    - "typer"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

TL;DR - jump to the [solution](#disable-completion-option).

[Typer](https://typer.tiangolo.com/) is great!

The outputs in this post come from Typer 0.29.4 on Python 3.14. Typer draws its help and error messages with
[Rich](https://github.com/Textualize/rich), so older versions print plainer text.

So I ran into a challenge while building a simple app where I didn't intend to provide the users autocompletion options and was wondering
how to disable the typical output that it prints out while invoking the program. E.g. for the app below, but created with a plain
`app = typer.Typer()`, running `python app.py --help` prints

```text
 Usage: app.py [OPTIONS]

╭─ Options ────────────────────────────────────────────────────────────────────╮
│ --lat                       <float>                                          │
│ --long                      <float>                                          │
│ --method                    <str>                                            │
│ --install-completion        <bool>   Install completion for the current      │
│                                      shell.                                  │
│ --show-completion           <bool>   Show completion for the current shell,  │
│                                      to copy it or customize the             │
│                                      installation.                           │
│ --help                      <bool>   Show this message and exit.             │
╰──────────────────────────────────────────────────────────────────────────────╯
```

As you can see, it is rather a simple app where only 3 inputs are provided and it just looks cluttered. So I wanted to disable it.

## Disable completion option

The trick is to pass `add_completion=False` argument while initialising the `typer.Typer` app, as described in the
[`typer.Typer` API reference](https://typer.tiangolo.com/reference/typer/) and shown below

```python
import typer

app = typer.Typer(add_completion=False)

@app.command()
def foo(lat: float = None, long: float = None, method: str = None):
    typer.echo(f"{lat}, {long}, {method}")



if __name__ == "__main__":
    app()
```

And now the output unsurprisingly looks like

```text
 Usage: app.py [OPTIONS]

╭─ Options ────────────────────────────────────────────────────────────────────╮
│ --lat           <float>                                                      │
│ --long          <float>                                                      │
│ --method        <str>                                                        │
│ --help          <bool>   Show this message and exit.                         │
╰──────────────────────────────────────────────────────────────────────────────╯
```
