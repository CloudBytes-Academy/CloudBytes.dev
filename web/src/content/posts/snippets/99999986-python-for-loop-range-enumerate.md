---
title: "Python For Loops, using range vs enumerate"
description: "How to use python for loops, using range vs enumerate"
pubDate: "2021-07-31"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "python-for-loops-using-range-vs-enumerate"
tags:
    - "python"
keywords:
    - "python"
    - "for loop"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---
Python for loops are different to the conventional programming languages in a key aspect, its syntax doesn't use an index or a counter. Instead, a `for` loop takes the items of a list (or any other iterable) one at a time, using Python's iterator protocol.

But that is a feature not a bug, the '*Pythonic*' way to write for loop is to run it over a range or a list by item and not by using an index to refer to the next element like C or Java. E.g.

```python
fruits = ['apple', 'orange', 'banana', 'tomato', 'cucumber']

for fruit in fruits:
    print(fruit)
```

Will print out
```bash
apple
orange
banana
tomato
cucumber
```

If we wanted to do the same in C, not withstanding the complexities, it would look like,
```c
#include <stdio.h>

int main(void)
{
    const char *fruits[] = {"apple", "orange", "banana", "tomato", "cucumber"};

    for (int i = 0; i < 5; i++)
    {
        printf("%s\n", fruits[i]);
    }
    return 0;
}
```

## Range and Enumerate functions

But there are many scenarios where you might need to iterate using index. For such cases, Python has two in-builts functions `range()` and `enumerate()` that provides this feature. 

### range()

Range is used to iterate over a sequence of numbers, e.g. to print 0 - 4, 

```python
for i in range(5):
    print(i)
```

We can use this to iterate over our fruits list with an index

```python
fruits = ['apple', 'orange', 'banana', 'tomato', 'cucumber']

for i in range(5):
    print(fruits[i])
```

But you now have a new problem, in the first example, we didn't have to worry about the length of the list, with range you do. You can still solve it by usng `len()` method

```python
fruits = ['apple', 'orange', 'banana', 'tomato', 'cucumber']
for i in range(len(fruits)):
    print(fruits[i])
```

### enumerate()

Instead of calculating the length and iterating over the list, we can also use enumerate() to get the same results.

```python
fruits = ['apple', 'orange', 'banana', 'tomato', 'cucumber']
for i, item in enumerate(fruits):
    print(f"Using index: {fruits[i]}")
    print(f"Using item: {item}")
```

## Range vs Enumerate: What should you use? 

As with most things, the answer is, it depends! And more often than not, it will end up being a personal choice. 

But from a performance perspective, we can test it. 

### Performance testing range() and enumerate()

Let's set up a test. We will generate a list of 9999 integers, check whether each one is a prime number, and add the result to an output list. We'll do this three times: iterating over the list directly (our baseline), using `range()`, and using `enumerate()`.

Each loop is wrapped in a function and timed with the [`timeit`](https://docs.python.org/3/library/timeit.html) module. It runs each function 10 times, repeats that 5 times, and keeps the fastest run, which is the one least disturbed by whatever else the computer is doing.

```python
from timeit import repeat


def prime(num):
    '''Function to compute if a number is prime'''
    if num < 2:
        return False
    for i in range(2, int(num/2)+1):
        if num % i == 0:
            return False
    return True


# Generating a list of integers
n = 9999
inputs = [i for i in range(n)]


def simple_iteration():
    outputs = []
    for number in inputs:
        outputs.append(f"{number} is prime? {prime(number)}")
    return outputs


def using_range():
    outputs = []
    for i in range(len(inputs)):
        outputs.append(f"{inputs[i]} is prime? {prime(inputs[i])}")
    return outputs


def using_enumerate():
    outputs = []
    for i, num in enumerate(inputs):
        outputs.append(f"{i} is prime? {prime(num)}")
    return outputs


for func in (simple_iteration, using_range, using_enumerate):
    # Run each loop 10 times, repeat that 5 times and keep the fastest run
    best = min(repeat(func, number=10, repeat=5)) / 10
    print(f"{func.__name__:<16} {best * 1000:.1f} ms per loop")
```

I ran these on an Intel Core i5-6500T (2.5 GHz, the test pinned to 2 of its 4 cores) with Python 3.14.11, in the official `python:3.14` Docker image. This was the first run:

```text
simple_iteration 200.0 ms per loop
using_range      197.6 ms per loop
using_enumerate  201.5 ms per loop
```

Over five runs, every result fell between 185 and 214 ms.

The three results are within a few percent of each other, and which one comes out on top changes from run to run. Nearly all of the time is spent inside `prime()`, so the way the loop gets to the next item barely matters.

### Measuring only the loop

To see the cost of the loop itself, we can time the same three loops doing nothing except getting each item:

```python
from timeit import repeat

inputs = list(range(9999))


def simple_iteration():
    for number in inputs:
        pass


def using_range():
    for i in range(len(inputs)):
        number = inputs[i]


def using_enumerate():
    for i, number in enumerate(inputs):
        pass


for func in (simple_iteration, using_range, using_enumerate):
    best = min(repeat(func, number=1000, repeat=5)) / 1000
    print(f"{func.__name__:<16} {best * 1_000_000:.0f} µs per loop")
```

On the same machine, the first run printed:

```text
simple_iteration 66 µs per loop
using_range      395 µs per loop
using_enumerate  403 µs per loop
```

Over five runs, iterating directly took 66-69 µs, `range()` 386-419 µs and `enumerate()` 380-518 µs.

Iterating over the list directly is the fastest by a wide margin. `range()` and `enumerate()` take about the same time as each other. But even the slowest loop spends well under a millisecond on 9999 items, which is nothing next to the work done in the loop body.

## Conclusion

The choice between `range()` and `enumerate()` makes no measurable difference once the loop does real work, so pick the one that reads best. Iterate over the list directly when you only need the items. When you need the index as well, `enumerate()` gives you both without calling `len()` or indexing back into the list.
