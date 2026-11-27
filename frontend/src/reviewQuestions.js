// Each question lists its correct answer first. The quiz shuffles the choices.
export const reviewQuestions = {
  'computer-science': [
    {
      cards: [
        ['In a map app, what is an example of input and output?', 'A destination is input. A suggested route is output.'],
        ['What does the map app do during processing?', 'It compares possible routes using the information it received.'],
        ['Why might a map app suggest a different route to the same destination?', 'New input, such as traffic information, can change which route it suggests.'],
      ],
      Easy: ['Which is an example of input to a map app?', 'The destination you type', 'The route it displays', 'The directions it reads aloud'],
      Medium: ['After comparing routes, what might a map app return?', 'A suggested route', 'The destination you already typed', 'The keyboard you used'],
      Hard: ['A map app changes its route when traffic changes. What changed before it returned the new route?', 'Information the app used to compare routes', 'The meaning of the destination address', 'The type of output from a route to a number'],
    },
    {
      cards: [
        ['What is an algorithm?', 'A set of steps for solving a problem.'],
        ['What should you start with when looking for the largest number?', 'The first number in the list.'],
        ['Why can starting at 0 give the wrong result?', 'If every number is negative, the algorithm may keep 0 even though 0 is not in the list.'],
      ],
      Easy: ['What describes an algorithm?', 'Steps that solve a problem', 'A computer screen', 'A list that must be empty'],
      Medium: ['When finding the largest number in 4, 9, 2, what should you keep after comparing 4 and 9?', '9', '4', '2'],
      Hard: ['What goes wrong if your largest-number algorithm starts with 0 for the list −4, −9, −2?', 'It can return 0, which is not in the list', 'It always returns the last input', 'It can no longer compare numbers'],
    },
    {
      cards: [
        ['How is a program different from a plan written in everyday words?', 'A program expresses instructions in a language the computer can run.'],
        ['What can a program return for a list containing only 7?', '7, because it is the only entry and therefore the largest.'],
        ['Why should a program check for an empty list first?', 'There is no first number to start with, so the program needs to handle that case separately.'],
      ],
      Easy: ['What makes instructions a program?', 'A computer can run them', 'They are written only on paper', 'They have no steps'],
      Medium: ['What should a program do before searching for the largest number?', 'Read the list of numbers', 'Display a result immediately', 'Delete the list'],
      Hard: ['What should a largest-number program do with an empty list?', 'Explain that there is no number to compare', 'Return 0 as the largest entry', 'Always repeat the last successful result'],
    },
  ],
  'problem-solving': [
    {
      cards: [
        ['What should you define before choosing steps?', 'The goal, or what a successful result looks like.'],
        ['What makes a goal easy to test?', 'It describes an observable result.'],
        ['How can you test the goal of a ten-minute timer?', 'Start it and check whether the reminder appears after ten minutes.'],
      ],
      Easy: ['What should you decide first when solving a problem?', 'What success looks like', 'The color of the final screen', 'How to reuse the finished work'],
      Medium: ['Which is a clear goal for a ten-minute study timer?', 'Show a reminder when ten minutes are up', 'Make it useful someday', 'Add more buttons'],
      Hard: ['Which observation best tests the ten-minute timer goal?', 'A reminder appears ten minutes after starting it', 'The start button is easy to see', 'The timer lets you choose a color'],
    },
    {
      cards: [
        ['Why split a big task into smaller parts?', 'Each part is easier to work on and test on its own.'],
        ['Name three parts of a study timer.', 'Accept a duration, count down, and display a reminder.'],
        ['The countdown reaches zero without a reminder. Which part should you check first?', 'The step that shows the reminder at zero.'],
      ],
      Easy: ['What does it mean to break down a task?', 'Divide it into smaller parts', 'Skip the hardest part', 'Give it a new name'],
      Medium: ['Which is one separate part of a study timer?', 'Accept the chosen duration', 'Build the whole app at once', 'Choose every future feature'],
      Hard: ['The countdown reaches zero, but no reminder appears. Which part should you check first?', 'The step that shows a reminder at zero', 'The step that accepts the duration', 'The countdown display before zero'],
    },
    {
      cards: [
        ['What could a study timer and a break timer reuse?', 'The countdown steps. Each can have a different duration or message.'],
        ['What two things can change without rewriting the countdown?', 'The duration and the reminder message.'],
        ['How would you use the same countdown for a five-minute break?', 'Give it a five-minute duration and a message that the break is over.'],
      ],
      Easy: ['What does it mean to reuse a solution?', 'Use an existing part for another task', 'Rewrite the same part every time', 'Remove every shared step'],
      Medium: ['What can stay the same when a study timer becomes a break timer?', 'How it counts down', 'The exact reminder text', 'The old duration'],
      Hard: ['Which design makes a timer easiest to reuse?', 'Pass the duration and reminder text into the same countdown', 'Write a separate countdown for each duration', 'Keep the ten-minute duration fixed inside the countdown'],
    },
  ],
  'data-structures': [
    {
      cards: [
        ['What does a list preserve?', 'The order of its items.'],
        ['What changes when you move the first song to the end of a playlist?', 'Its position in the list, which changes when it plays.'],
        ['Can a list contain the same item twice?', 'Yes. A playlist can include the same song in two positions.'],
      ],
      Easy: ['Which structure keeps items in order?', 'A list', 'A single key', 'A reminder'],
      Medium: ['What follows mango in the list apple, mango, banana?', 'Banana', 'Apple', 'Mango'],
      Hard: ['Why keep a playlist as an ordered list?', 'Each track has a position that determines what plays next', 'Every track automatically plays at the same time', 'You can find songs only by typing their names'],
    },
    {
      cards: [
        ['Who goes first in a queue?', 'The person or item that arrived first.'],
        ['Where does a new item join a queue?', 'At the back.'],
        ['What does first in, first out mean?', 'The item that arrived earliest is the next one to leave.'],
      ],
      Easy: ['Which rule does a queue follow?', 'First in, first out', 'Last in, first out', 'Shortest item first'],
      Medium: ['Mia joins a queue, then Sam, then Jo. Who goes after Mia?', 'Sam', 'Jo', 'Mia again'],
      Hard: ['Mia and Sam are in a queue. Mia leaves, then Jo joins. Who is served next?', 'Sam', 'Jo', 'Mia'],
    },
    {
      cards: [
        ['How do a key and a value work together?', 'You use a key to look up its matching value.'],
        ['Why might a name be a poor key for one exact contact?', 'Two people can have the same name.'],
        ['What could you use to look up one exact contact?', 'A unique contact ID.'],
      ],
      Easy: ['What do you use to look up a matching value?', 'A key', 'A countdown', 'A queue position'],
      Medium: ['If a route number is a key, what could its value be?', 'The times that bus departs', 'The search button', 'The act of typing'],
      Hard: ['Two contacts have the same name. What would be a better key for a lookup that returns one exact contact?', 'A unique contact ID', 'Their shared name', 'The number of contacts in the list'],
    },
  ],
};
