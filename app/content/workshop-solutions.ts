/** Worked solutions for guided and independent browser tasks, not auto-grading evidence. */
export const workshopSolutions:Record<string,{starter:string;solution:string}> = {
 "python-variables-workshop-1":{
  starter:"price = 240\nitems = 3\ndiscount = 0.15\n# Compute subtotal, discount_amount, total.\n",
  solution:"price = 240\nitems = 3\ndiscount = 0.15\nsubtotal = price * items\ndiscount_amount = subtotal * discount\ntotal = subtotal - discount_amount\nprint(subtotal)\nprint(discount_amount)\nprint(total)\n# Change items to 2 and rerun."
 },
 "python-variables-workshop-2":{
  starter:"available = 512\ncount = 4\nsize = 125\nreserved = 60\n# Compute total_usage and free_space.\n",
  solution:"available = 512\ncount = 4\nsize = 125\nreserved = 60\ntotal_usage = count * size + reserved\nfree_space = available - total_usage\nprint(total_usage)\nprint(free_space)\n# Change count to 3 and rerun."
 },
 "ml-supervised-logistic-workshop-1":{starter:"import math\nx1 = 2\nx2 = 1\n# Calculate z, probability and predicted class.\n",solution:"import math\nx1 = 2\nx2 = 1\nz = 0.8 * x1 - 0.4 * x2 - 0.2\np = 1 / (1 + math.exp(-z))\nprint(round(z, 4), round(p, 4), int(p >= 0.5))"},
 "ml-ensembles-bagging-workshop-1":{starter:"all_rows = set(range(6))\na = [0,0,2,3,3,5]\nb = [1,2,2,4,5,5]\n",solution:"all_rows = set(range(6))\na = [0,0,2,3,3,5]\nb = [1,2,2,4,5,5]\nprint(sorted(all_rows - set(a)))\nprint(sorted(all_rows - set(b)))"},
 "fit-the-line-workshop-1":{
  starter:"x = [1, 2]\ny = [3, 5]\nw, b = 1, 0\nlr = 0.05\n# Calculate errors, MSE, gradients, and updated parameters.\n",
  solution:"x = [1, 2]\ny = [3, 5]\nw, b = 1, 0\nlr = 0.05\nerrors = [w*a + b - t for a,t in zip(x,y)]\nmse_before = sum(e**2 for e in errors) / len(x)\ndw = sum(2*e*a for e,a in zip(errors,x)) / len(x)\ndb = sum(2*e for e in errors) / len(x)\nw = w - lr*dw\nb = b - lr*db\nmse_after = sum((w*a+b-t)**2 for a,t in zip(x,y)) / len(x)\nprint(dw, db, w, b)\nprint(round(mse_before,4), round(mse_after,4))"
 },
 "fit-the-line-workshop-2":{
  starter:"x = [1, 2]\ny = [3, 5]\n# Study learning rates 0.01 and 0.1.\n",
  solution:"x = [1, 2]\ny = [3, 5]\nfor lr in [0.01, 0.1]:\n    w, b = 0.0, 0.0\n    losses = []\n    for step in range(10):\n        errors = [w*a+b-t for a,t in zip(x,y)]\n        losses.append(sum(e*e for e in errors)/len(x))\n        dw = sum(2*e*a for e,a in zip(errors,x))/len(x)\n        db = sum(2*e for e in errors)/len(x)\n        w -= lr*dw\n        b -= lr*db\n    prediction = w*3+b\n    print(lr, round(w,4), round(b,4), round(prediction,4), round(abs(7-prediction),4))\n    plot(list(enumerate(losses)), kind='line', title=f'Learning rate {lr}', xlabel='step', ylabel='MSE')"
 },
 "linear-regression-course-workshop-1":{
  starter:"x = [0,1,2,3]\ny = [1,4,4,7]\ntest_x = [4,5]\ntest_y = [8,10]\n# Fit using training x and y only.\n",
  solution:"x = [0,1,2,3]\ny = [1,4,4,7]\ntest_x = [4,5]\ntest_y = [8,10]\nx_mean = sum(x)/len(x)\ny_mean = sum(y)/len(y)\nw = sum((a-x_mean)*(b-y_mean) for a,b in zip(x,y))/sum((a-x_mean)**2 for a in x)\nb = y_mean - w*x_mean\npredicted = [w*a+b for a in test_x]\nmae = sum(abs(a-t) for a,t in zip(predicted,test_y))/len(test_y)\nbaseline = sum(abs(y_mean-t) for t in test_y)/len(test_y)\nprint(round(w,4), round(b,4), [round(v,4) for v in predicted])\nprint(round(mae,4), round(baseline,4))"
 },
};
